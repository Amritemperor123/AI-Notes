import { useNavigate } from 'react-router-dom';
import { Calendar, Tag as TagIcon, ChevronRight } from 'lucide-react';

type NoteType = {
  id: string;
  title?: string;
  content?: string;
  updated_at?: string;
  tags?: string[];
};

type NoteListProps = {
  notes: NoteType[];
  loading: boolean;
};

const NoteList = ({ notes, loading }: NoteListProps) => {
  const navigate = useNavigate();

  if (loading) return <div className="text-center py-10">Loading notes...</div>;
  if (notes.length === 0) return (
    <div className="text-center py-20 bg-white rounded-xl border-2 border-dashed border-slate-200">
      <p className="text-slate-500">No notes found. Create your first note!</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {notes.map(note => (
        <div 
          key={note.id}
          onClick={() => navigate(`/notes/${note.id}`)}
          className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start mb-4">
            <h3 className="text-lg font-bold text-slate-900 group-hover:text-primary-600 transition-colors line-clamp-1">
              {note.title || 'Untitled Note'}
            </h3>
            <ChevronRight className="text-slate-300 group-hover:text-primary-400" size={20} />
          </div>
          
          <p className="text-slate-600 text-sm line-clamp-3 mb-4 h-15">
            {note.content || <span className="italic text-slate-400">No content</span>}
          </p>

          <div className="flex flex-wrap gap-2 mt-auto pt-4 border-t border-slate-50">
            <div className="flex items-center gap-1 text-xs text-slate-400 mr-2">
              <Calendar size={14} />
              {note.updated_at ? new Date(note.updated_at).toLocaleDateString() : 'Unknown date'}
            </div>
            {note.tags && note.tags.slice(0, 3).map(tag => (
              <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium uppercase tracking-wider">
                <TagIcon size={10} /> {tag}
              </span>
            ))}
            {note.tags && note.tags.length > 3 && (
              <span className="text-[10px] text-slate-400 flex items-center">+{note.tags.length - 3} more</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default NoteList;
