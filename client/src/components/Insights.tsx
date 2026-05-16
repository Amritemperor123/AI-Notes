import { type ReactNode, useState, useEffect } from 'react';
import { insightService } from '../services/api';
import { 
  FileText, Tag as TagIcon, Sparkles, 
  TrendingUp, Clock, ChevronRight
} from 'lucide-react';

type RecentNoteInsight = {
  title: string;
  updated_at: string;
};

type TopTagInsight = {
  name: string;
  count: number;
};

type InsightsData = {
  totalNotes: number;
  aiUsage: number;
  topTags: TopTagInsight[];
  recentlyEdited: RecentNoteInsight[];
};

const Insights = () => {
  const [insights, setInsights] = useState<InsightsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await insightService.getInsights();
        setInsights(res.data);
      } catch (err) {
        console.error('Failed to fetch insights', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  if (loading) return <div className="text-center py-10">Loading insights...</div>;
  if (!insights) return <div className="text-center py-10">No insights available.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-bold text-slate-900">Workspace Insights</h2>
        <p className="text-slate-500">Overview of your productivity and AI usage.</p>
      </div>

      {insights && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard 
            icon={<FileText className="text-blue-600" />} 
            label="Total Notes" 
            value={insights.totalNotes} 
            color="bg-blue-50"
          />
          <StatCard 
            icon={<Sparkles className="text-purple-600" />} 
            label="AI Enhancements" 
            value={insights.aiUsage} 
            color="bg-purple-50"
          />
          <StatCard 
            icon={<TagIcon className="text-green-600" />} 
            label="Active Tags" 
            value={insights.topTags.length} 
            color="bg-green-50"
          />
          <StatCard 
            icon={<TrendingUp className="text-orange-600" />} 
            label="Recent Activity" 
            value={insights.recentlyEdited.length} 
            color="bg-orange-50"
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recently Edited */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold text-lg">
            <Clock size={20} className="text-slate-400" /> Recently Edited
          </div>
          <div className="space-y-4">
            {insights.recentlyEdited.map((note: RecentNoteInsight, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-xl transition-colors group cursor-pointer">
                <div className="flex flex-col">
                  <span className="font-medium text-slate-800 group-hover:text-primary-600">{note.title}</span>
                  <span className="text-xs text-slate-400">{new Date(note.updated_at).toLocaleDateString()}</span>
                </div>
                <ChevronRight size={16} className="text-slate-300 group-hover:text-primary-400" />
              </div>
            ))}
            {insights.recentlyEdited.length === 0 && <p className="text-slate-400 text-sm">No recent activity.</p>}
          </div>
        </div>

        {/* Top Tags */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div className="flex items-center gap-2 mb-6 text-slate-900 font-bold text-lg">
            <TagIcon size={20} className="text-slate-400" /> Popular Tags
          </div>
          <div className="space-y-4">
            {insights.topTags.map((tag: TopTagInsight, i: number) => (
              <div key={i} className="flex items-center gap-4">
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary-500 rounded-full" 
                    style={{ width: `${(tag.count / insights.totalNotes) * 100}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-slate-700 min-w-[80px]">{tag.name}</span>
                <span className="text-xs text-slate-400">{tag.count} notes</span>
              </div>
            ))}
            {insights.topTags.length === 0 && <p className="text-slate-400 text-sm">No tags used yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

type StatCardProps = {
  icon: ReactNode;
  label: string;
  value: number;
  color: string;
};

const StatCard = ({ icon, label, value, color }: StatCardProps) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex items-center gap-4 hover:shadow-md transition-shadow">
    <div className={`p-3 rounded-xl ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-medium text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

export default Insights;
