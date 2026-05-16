import { type KeyboardEvent, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { noteService } from '../services/api';
import { 
  Sparkles, Share2, Trash2, 
  ArrowLeft, Tag as TagIcon, X, Check,
  Link as LinkIcon
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';

type NoteType = {
  id: string;
  title: string;
  content: string;
  tags: string[];
  is_public?: boolean;
  share_id?: string;
  summary?: string;
  action_items?: string | string[];
};

type ShareData = {
  is_public: boolean;
  share_id: string;
};

type NoteEditorProps = {
  onUpdate: () => void;
};

const NoteEditor = ({ onUpdate }: NoteEditorProps) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [note, setNote] = useState<NoteType>({ title: '', content: '', tags: [], id: '' });
  const [isSaving, setIsSaving] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [isPreview, setIsPreview] = useState(false);
  const [shareData, setShareData] = useState<ShareData | null>(null);

  useEffect(() => {
    const fetchNote = async () => {
      if (!id) return;

      try {
        const res = await noteService.getNotes();
        const currentNote = res.data.find((n: NoteType) => n.id === id);
        if (currentNote) {
          setNote(currentNote);
          setShareData({ is_public: !!currentNote.is_public, share_id: currentNote.share_id || '' });
        }
      } catch (err) {
        console.error('Failed to fetch note', err);
      }
    };
    fetchNote();
  }, [id]);

  const handleSave = async (updatedFields: Partial<NoteType>) => {
    if (!id) return;
    setIsSaving(true);
    try {
      await noteService.updateNote(id, { ...note, ...updatedFields });
      setNote(prev => ({ ...prev, ...updatedFields }));
      onUpdate();
    } catch (err) {
      console.error('Failed to save note', err);
    } finally {
      setTimeout(() => setIsSaving(false), 500);
    }
  };

  const debounce = <T extends unknown[]>(func: (...args: T) => void, wait: number) => {
    let timeout: ReturnType<typeof setTimeout> | null = null;
    return (...args: T) => {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    };
  };

  const debouncedSave = useCallback(debounce(handleSave, 60000), [handleSave]);

  const handleChange = (field: 'title' | 'content', value: string) => {
    setNote(prev => ({ ...prev, [field]: value }));
    debouncedSave({ [field]: value });
  };

  const handleAddTag = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && newTag.trim()) {
      const updatedTags = [...new Set([...note.tags, newTag.trim()])];
      setNote(prev => ({ ...prev, tags: updatedTags }));
      handleSave({ tags: updatedTags });
      setNewTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const updatedTags = note.tags.filter(t => t !== tagToRemove);
    setNote(prev => ({ ...prev, tags: updatedTags }));
    handleSave({ tags: updatedTags });
  };

  const handleGenerateAI = async () => {
    if (!id) return;
    setIsGenerating(true);
    console.log('Generating AI summary for note:', id);
    try {
      const res = await noteService.generateAI(id);
      console.log('AI Response received:', res.data);
      
      const updatedNote = { 
        ...note, 
        summary: res.data.summary, 
        action_items: JSON.stringify(res.data.action_items),
        title: res.data.suggested_title || note.title
      };
      
      setNote(updatedNote);
      onUpdate();
    } catch (err) {
      console.error('AI generation failed', err);
      alert('AI generation failed. Please check the console for details.');
    } finally {
      setIsGenerating(false);
    }
  };

  const getActionItems = () => {
    try {
      if (!note.action_items) return [];
      const parsed = typeof note.action_items === 'string' 
        ? JSON.parse(note.action_items) 
        : note.action_items;
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      console.error('Error parsing action items:', e);
      return [];
    }
  };

  const actionItems = getActionItems();
  const hasAISubs = !!(note.summary || actionItems.length > 0);

  const [isSharing, setIsSharing] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleToggleShare = async () => {
    if (!id) return;
    setIsSharing(true);
    console.log('Toggling share for note:', id);

    try {
      const res = await noteService.toggleShare(id);
      console.log('Share response:', res.data);
      setShareData(res.data);
      onUpdate();
    } catch (err) {
      console.error('Sharing failed', err);
      alert('Failed to toggle sharing. Check the console for details.');
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const handleDelete = async () => {
    if (!id) return;

    if (window.confirm('Are you sure you want to archive this note?')) {
      try {
        await noteService.deleteNote(id);
        onUpdate();
        navigate('/notes');
      } catch (err) {
        console.error('Delete failed', err);
      }
    }
  };

  const shareUrl = shareData?.share_id ? `${window.location.origin}/shared/${shareData.share_id}` : '';

  return (
    <div className="max-w-4xl mx-auto pb-20">
      <div className="flex items-center justify-between mb-8">
        <button 
          onClick={() => navigate('/notes')}
          className="flex items-center gap-2 text-slate-500 hover:text-slate-700 transition-colors"
        >
          <ArrowLeft size={20} /> Back to notes
        </button>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 flex items-center gap-1">
            {isSaving ? (
              <><span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" /> Saving...</>
            ) : (
              <><Check size={14} className="text-green-500" /> Saved</>
            )}
          </span>
          <button 
            onClick={handleGenerateAI}
            disabled={isGenerating || !note.content}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${isGenerating ? 'bg-purple-100 text-purple-400' : 'bg-purple-600 text-white hover:bg-purple-700 shadow-sm'}`}
          >
            <Sparkles size={18} />
            {isGenerating ? 'Thinking...' : 'AI Enhance'}
          </button>
          <button 
            onClick={handleToggleShare}
            disabled={isSharing}
            className={`p-2 rounded-lg border transition-all ${shareData?.is_public ? 'bg-blue-50 border-blue-200 text-blue-600' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'} ${isSharing ? 'opacity-50 cursor-not-allowed' : ''}`}
            title="Share note"
          >
            <Share2 size={20} className={isSharing ? 'animate-spin' : ''} />
          </button>
          <button 
            onClick={handleDelete}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all"
            title="Archive note"
          >
            <Trash2 size={20} />
          </button>
        </div>
      </div>

      {shareData?.is_public && (
        <div className="mb-8 p-4 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3 text-blue-800 text-sm">
            <LinkIcon size={18} />
            <span>Public link: <a href={shareUrl} target="_blank" className="underline font-medium">{shareUrl}</a></span>
          </div>
          <button
            onClick={handleCopyLink}
            className="text-xs bg-white px-3 py-1.5 rounded-lg border border-blue-200 text-blue-600 hover:bg-blue-100 transition-colors"
          >
            {copySuccess ? 'Copied!' : 'Copy Link'}
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8">
          <input
            type="text"
            className="w-full text-4xl font-bold text-slate-900 border-none focus:ring-0 placeholder:text-slate-200 mb-6"
            placeholder="Note Title"
            value={note.title}
            onChange={(e) => handleChange('title', e.target.value)}
          />

          <div className="flex flex-wrap gap-2 mb-8 items-center">
            {note.tags.map(tag => (
              <span key={tag} className="flex items-center gap-1 px-3 py-1 bg-slate-100 text-slate-700 rounded-full text-sm font-medium">
                <TagIcon size={14} />
                {tag}
                <button onClick={() => handleRemoveTag(tag)} className="hover:text-red-500 ml-1">
                  <X size={14} />
                </button>
              </span>
            ))}
            <div className="relative">
              <TagIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
              <input
                type="text"
                className="pl-9 pr-4 py-1.5 bg-slate-50 border-slate-200 focus:bg-white focus:ring-primary-500 rounded-full text-sm w-32 focus:w-48 transition-all"
                placeholder="Add tag..."
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={handleAddTag}
              />
            </div>
          </div>

          <div className="flex border-b border-slate-100 mb-6">
            <button 
              onClick={() => setIsPreview(false)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${!isPreview ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              Write
            </button>
            <button 
              onClick={() => setIsPreview(true)}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${isPreview ? 'border-primary-600 text-primary-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
            >
              Preview
            </button>
          </div>

          {isPreview ? (
            <div className="prose prose-slate max-w-none min-h-[400px]">
              <ReactMarkdown>{note.content || '*No content yet*'}</ReactMarkdown>
            </div>
          ) : (
            <textarea
              className="w-full min-h-[400px] text-lg text-slate-700 border-none focus:ring-0 resize-none placeholder:text-slate-300"
              placeholder="Start writing..."
              value={note.content}
              onChange={(e) => handleChange('content', e.target.value)}
            />
          )}
        </div>

        {hasAISubs && (
          <div className="bg-slate-50 border-t border-slate-100 p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
            {note.summary && (
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <Sparkles size={16} className="text-purple-500" /> AI Summary
                </h3>
                <p className="text-slate-700 italic leading-relaxed">{note.summary}</p>
              </div>
            )}
            {actionItems.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-3">Action Items</h3>
                <ul className="space-y-2">
                  {actionItems.map((item, i) => (
                    <li key={i} className="flex items-start gap-3 text-slate-700">
                      <div className="mt-1.5 w-1.5 h-1.5 bg-primary-500 rounded-full flex-shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NoteEditor;
