import React, { useRef, useState } from 'react';
import { Search, Upload, Sparkles, Loader2 } from 'lucide-react';

interface DiscoveryPanelProps {
  onDiscover: (productKeyword: string, location: string, limit: number) => Promise<void>;
  onUploadCsv: (file: File) => Promise<void>;
  onClassifyAll: () => Promise<void>;
  unclassifiedCount: number;
}

export const DiscoveryPanel: React.FC<DiscoveryPanelProps> = ({
  onDiscover,
  onUploadCsv,
  onClassifyAll,
  unclassifiedCount,
}) => {
  const [productKeyword, setProductKeyword] = useState('Singing Bowls');
  const [location, setLocation] = useState('Houston, Texas');
  const [limit, setLimit] = useState(10);
  const [isSearching, setIsSearching] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productKeyword.trim() || !location.trim()) return;
    setIsSearching(true);
    try {
      await onDiscover(productKeyword.trim(), location.trim(), limit);
    } finally {
      setIsSearching(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      await onUploadCsv(file);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClassifyClick = async () => {
    setIsClassifying(true);
    try {
      await onClassifyAll();
    } finally {
      setIsClassifying(false);
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        {/* Live Search Form */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
        >
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Product Category
            </label>
            <input
              type="text"
              value={productKeyword}
              onChange={(e) => setProductKeyword(e.target.value)}
              placeholder="e.g., Singing Bowls, Brass Decor"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Target Country / City
            </label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Houston, Texas"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Max Results
            </label>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={20}>20</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={isSearching}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {isSearching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              {isSearching ? 'Scraping...' : 'Find Buyers'}
            </button>
          </div>
        </form>

        {/* Secondary Actions: CSV Import & Gemini Classification */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            {isUploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            Import CSV
          </button>

          <button
            type="button"
            onClick={handleClassifyClick}
            disabled={isClassifying || unclassifiedCount === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50 cursor-pointer"
          >
            {isClassifying ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            AI Classify ({unclassifiedCount})
          </button>
        </div>
      </div>
    </div>
  );
};