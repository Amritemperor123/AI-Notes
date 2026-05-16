import { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { noteService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { 
  Plus, Search, LayoutDashboard, FileText, 
  LogOut, Tag as TagIcon,
  Menu
} from 'lucide-react';
import NoteList from '../components/NoteList';
import NoteEditor from '../components/NoteEditor';
import Insights from '../components/Insights';

type NoteType = {
  id: string;
  title: string;
  content?: string;
  tags?: string[];
  updated_at?: string;
  [key: string]: unknown;
};

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [notes, setNotes] = useState<NoteType[]>([]);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const fetchNotes = async () => {
    try {
      const res = await noteService.getNotes({ search, tag: selectedTag });
      setNotes(res.data);
    } catch (err) {
      console.error('Failed to fetch notes', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, [search, selectedTag]);

  const handleCreateNote = async () => {
    try {
      const res = await noteService.createNote({ title: 'Untitled Note', content: '' });
      await fetchNotes();
      navigate(`/notes/${res.data.id}`);
    } catch (err) {
      console.error('Failed to create note', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const allTags = Array.from(new Set(notes.flatMap(n => n.tags || [])));

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-20 lg:hidden" 
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 z-30 transform transition-transform duration-200 lg:relative lg:translate-x-0
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="p-6">
            <h1 className="text-2xl font-bold text-primary-600 flex items-center gap-2">
              <FileText /> AI Notes
            </h1>
          </div>

          <nav className="flex-1 px-4 space-y-2 overflow-y-auto">
            <button 
              onClick={() => { navigate('/'); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <LayoutDashboard size={20} />
              Insights
            </button>
            <button 
              onClick={() => { navigate('/notes'); setIsSidebarOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2 text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <FileText size={20} />
              All Notes
            </button>

            <div className="mt-8">
              <h3 className="px-4 text-xs font-semibold text-slate-400 uppercase tracking-wider">Tags</h3>
              <div className="mt-2 space-y-1">
                <button
                  onClick={() => setSelectedTag('')}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm ${selectedTag === '' ? 'bg-primary-50 text-primary-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  <TagIcon size={16} /> All Tags
                </button>
                {allTags.map(tag => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(tag)}
                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm ${selectedTag === tag ? 'bg-primary-50 text-primary-700 font-medium' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    <TagIcon size={16} /> {tag}
                  </button>
                ))}
              </div>
            </div>
          </nav>

          <div className="p-4 border-t border-slate-200">
            <div className="flex items-center gap-3 px-4 py-2 mb-2">
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold uppercase">
                {user?.name?.[0]}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{user?.name}</p>
              </div>
            </div>
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors text-sm"
            >
              <LogOut size={18} />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 lg:px-8">
          <div className="flex items-center gap-4 flex-1">
            <button 
              className="lg:hidden p-2 text-slate-500" 
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>
            <div className="relative max-w-md w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Search notes..."
                className="w-full pl-10 pr-4 py-2 bg-slate-100 border-transparent focus:bg-white focus:ring-2 focus:ring-primary-500 rounded-lg text-sm transition-all"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
          <button 
            onClick={handleCreateNote}
            className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-all text-sm"
          >
            <Plus size={18} />
            New Note
          </button>
        </header>

        {/* Dynamic Content Area */}
        <div className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Routes>
            <Route path="/" element={<Insights />} />
            <Route path="/notes" element={<NoteList notes={notes} loading={loading} />} />
            <Route path="/notes/:id" element={<NoteEditor onUpdate={fetchNotes} />} />
          </Routes>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
