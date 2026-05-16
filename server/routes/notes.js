const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const auth = require('../middleware/auth');
const axios = require('axios');

const router = express.Router();

// Get all notes for user
router.get('/', auth, (req, res) => {
  const { search, tag } = req.query;
  let query = 'SELECT n.*, (SELECT GROUP_CONCAT(t.name) FROM tags t JOIN note_tags nt ON t.id = nt.tag_id WHERE nt.note_id = n.id) as tags FROM notes n WHERE n.user_id = ? AND n.is_archived = 0';
  const params = [req.user.id];

  if (search) {
    query += ' AND (n.title LIKE ? OR n.content LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }

  if (tag) {
    query += ' AND n.id IN (SELECT note_id FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE t.name = ?)';
    params.push(tag);
  }

  query += ' ORDER BY n.updated_at DESC';

  try {
    const notes = db.prepare(query).all(...params);
    res.json(notes.map(n => ({ ...n, tags: n.tags ? n.tags.split(',') : [] })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch notes' });
  }
});

// Create a new note
router.post('/', auth, (req, res) => {
  const { title, content, tags } = req.body;
  const id = uuidv4();
  const userId = req.user.id;

  try {
    const transaction = db.transaction(() => {
      db.prepare('INSERT INTO notes (id, user_id, title, content) VALUES (?, ?, ?, ?)')
        .run(id, userId, title || 'Untitled Note', content || '');

      if (tags && Array.isArray(tags)) {
        for (const tagName of tags) {
          let tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(tagName);
          if (!tag) {
            const tagId = uuidv4();
            db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
            tag = { id: tagId };
          }
          db.prepare('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)').run(id, tag.id);
        }
      }
    });

    transaction();
    res.status(201).json({ id, title, content, tags: tags || [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create note' });
  }
});

// Update a note
router.patch('/:id', auth, (req, res) => {
  const { title, content, tags, is_archived } = req.body;
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!note) return res.status(404).json({ error: 'Note not found' });

    const transaction = db.transaction(() => {
      if (title !== undefined || content !== undefined || is_archived !== undefined) {
        let updateQuery = 'UPDATE notes SET updated_at = CURRENT_TIMESTAMP';
        const params = [];
        if (title !== undefined) { updateQuery += ', title = ?'; params.push(title); }
        if (content !== undefined) { updateQuery += ', content = ?'; params.push(content); }
        if (is_archived !== undefined) { updateQuery += ', is_archived = ?'; params.push(is_archived ? 1 : 0); }
        updateQuery += ' WHERE id = ?';
        params.push(id);
        db.prepare(updateQuery).run(...params);
      }

      if (tags && Array.isArray(tags)) {
        db.prepare('DELETE FROM note_tags WHERE note_id = ?').run(id);
        for (const tagName of tags) {
          let tag = db.prepare('SELECT id FROM tags WHERE name = ?').get(tagName);
          if (!tag) {
            const tagId = uuidv4();
            db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(tagId, tagName);
            tag = { id: tagId };
          }
          db.prepare('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)').run(id, tag.id);
        }
      }
    });

    transaction();
    res.json({ message: 'Note updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update note' });
  }
});

// Generate AI summary
router.post('/:id/generate', auth, async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!note) return res.status(404).json({ error: 'Note not found' });

    if (!note.content || note.content.length < 10) {
      return res.status(400).json({ error: 'Note content too short for AI analysis' });
    }

    let aiResponse;
    try {
      console.log('Calling LM Studio API at:', process.env.LM_STUDIO_API);
      const response = await axios.post(`${process.env.LM_STUDIO_API}/chat/completions`, {
        model: "local-model",
        messages: [
          { 
            role: "system", 
            content: "Summarize the note. You MUST respond with ONLY a valid JSON object. Do not include introductory text or markdown formatting. Fields: 'summary' (string), 'action_items' (array of strings), 'suggested_title' (string)." 
          },
          { role: "user", content: note.content }
        ]
      }, { timeout: 450000 });
      
      const message = response.data.choices[0].message;
      // Some models put output in reasoning_content or content
      const fullContent = (message.content || '') + (message.reasoning_content || '');
      console.log('LM Studio raw response length:', fullContent.length);
      
      // Attempt to extract JSON even if the model adds markdown formatting or reasoning
      const jsonMatch = fullContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          aiResponse = JSON.parse(jsonMatch[0]);
        } catch (parseError) {
          console.error('Initial JSON parse failed, trying to clean string:', parseError.message);
          // If parse fails, it might be due to trailing characters or model hallucinations
          // Basic cleanup: find last closing brace
          const lastBrace = jsonMatch[0].lastIndexOf('}');
          const cleaned = jsonMatch[0].substring(0, lastBrace + 1);
          aiResponse = JSON.parse(cleaned);
        }
      } else {
        throw new Error('No JSON object found in response');
      }
    } catch (err) {
      console.error('AI logic failed:', err.message);
      aiResponse = {
        summary: "The AI model provided a response that couldn't be automatically parsed. Please try again or ensure your model is configured to output JSON.",
        action_items: ["Manual review required"],
        suggested_title: note.title
      };
    }

    db.prepare("UPDATE notes SET summary = ?, action_items = ?, title = CASE WHEN title = 'Untitled Note' THEN ? ELSE title END WHERE id = ?")
      .run(aiResponse.summary, JSON.stringify(aiResponse.action_items), aiResponse.suggested_title, id);

    db.prepare('INSERT INTO ai_usage (id, user_id, note_id, type) VALUES (?, ?, ?, ?)')
      .run(uuidv4(), userId, id, 'summary_generation');

    res.json(aiResponse);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate AI summary' });
  }
});

module.exports = router;
