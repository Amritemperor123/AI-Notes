import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { noteService } from '../services/api';
import { Calendar, User, Tag as TagIcon } from 'lucide-react';

type SharedNoteType = {
  title: string;
  author_name: string;
  updated_at: string;
  tags?: string[];
  content: string;
  summary?: string;
};

const SharedNote = () => {
  const { shareId } = useParams<{ shareId: string }>();
  const [note, setNote] = useState<SharedNoteType | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchNote = async () => {
      if (!shareId) {
        setError('Invalid share link');
        setLoading(false);
        return;
      }

      try {
        const res = await noteService.getSharedNote(shareId);
        setNote(res.data);
      } catch (err) {
        setError('Note not found or no longer public');
      } finally {
        setLoading(false);
      }
    };
    fetchNote();
  }, [shareId]);

  if (loading) return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  if (error) return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <h1 className="text-2xl font-bold text-slate-800 mb-4">{error}</h1>
      <Link to="/login" className="text-primary-600 hover:underline">Go to Login</Link>
    </div>
  );

  if (!note) return null;

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-6">{note.title}</h1>
          
          <div className="flex flex-wrap gap-4 mb-8 text-sm text-slate-500 border-b border-slate-100 pb-6">
            <div className="flex items-center gap-1">
              <User size={16} />
              <span>{note.author_name}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar size={16} />
              <span>{new Date(note.updated_at).toLocaleDateString()}</span>
            </div>
            {note.tags?.length ? (
              <div className="flex items-center gap-2">
                <TagIcon size={16} />
                <div className="flex gap-1">
                  {note.tags.map((tag: string) => (
                    <span key={tag} className="bg-slate-100 px-2 py-0.5 rounded text-slate-600">{tag}</span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="prose prose-slate max-w-none">
            <ReactMarkdown>{note.content}</ReactMarkdown>
          </div>

          {note.summary && (
            <div className="mt-12 bg-primary-50 p-6 rounded-lg border border-primary-100">
              <h3 className="text-lg font-semibold text-primary-900 mb-2">AI Summary</h3>
              <p className="text-primary-800 italic">{note.summary}</p>
            </div>
          )}
        </div>
      </div>
      <div className="mt-8 text-center">
        <p className="text-slate-500 text-sm">Created with AI Notes Workspace</p>
      </div>
    </div>
  );
};

export default SharedNote;
