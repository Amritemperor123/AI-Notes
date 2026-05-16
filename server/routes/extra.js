const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

// Toggle sharing
router.post('/:id/share', auth, (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const note = db.prepare('SELECT * FROM notes WHERE id = ? AND user_id = ?').get(id, userId);
    if (!note) return res.status(404).json({ error: 'Note not found' });

    const newPublicStatus = note.is_public ? 0 : 1;
    const shareId = newPublicStatus ? uuidv4() : null;

    db.prepare('UPDATE notes SET is_public = ?, share_id = ? WHERE id = ?')
      .run(newPublicStatus, shareId, id);

    res.json({ is_public: !!newPublicStatus, share_id: shareId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update share status' });
  }
});

// Get shared note (Public)
router.get('/shared/:shareId', (req, res) => {
  const { shareId } = req.params;

  try {
    const note = db.prepare(`
      SELECT n.*, u.name as author_name, 
      (SELECT GROUP_CONCAT(t.name) FROM tags t JOIN note_tags nt ON t.id = nt.tag_id WHERE nt.note_id = n.id) as tags
      FROM notes n 
      JOIN users u ON n.user_id = u.id 
      WHERE n.share_id = ? AND n.is_public = 1
    `).get(shareId);

    if (!note) return res.status(404).json({ error: 'Shared note not found' });

    res.json({ ...note, tags: note.tags ? note.tags.split(',') : [] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch shared note' });
  }
});

// Productivity Insights
router.get('/insights', auth, (req, res) => {
  const userId = req.user.id;

  try {
    const totalNotes = db.prepare('SELECT COUNT(*) as count FROM notes WHERE user_id = ? AND is_archived = 0').get(userId).count;
    
    const recentlyEdited = db.prepare('SELECT title, updated_at FROM notes WHERE user_id = ? AND is_archived = 0 ORDER BY updated_at DESC LIMIT 5').all(userId);
    
    const topTags = db.prepare(`
      SELECT t.name, COUNT(*) as count 
      FROM tags t 
      JOIN note_tags nt ON t.id = nt.tag_id 
      JOIN notes n ON nt.note_id = n.id 
      WHERE n.user_id = ? 
      GROUP BY t.name 
      ORDER BY count DESC 
      LIMIT 5
    `).all(userId);

    const aiUsage = db.prepare('SELECT COUNT(*) as count FROM ai_usage WHERE user_id = ?').get(userId).count;

    res.json({
      totalNotes,
      recentlyEdited,
      topTags,
      aiUsage
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch insights' });
  }
});

module.exports = router;
