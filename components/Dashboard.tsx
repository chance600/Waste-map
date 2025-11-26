import React, { useState, useMemo, useEffect } from 'react';
import { BioAsset, SectorColor } from '../types';
import { MOCK_ASSETS } from '../constants';
import BioMap from './BioMap';
import ChatPanel from './ChatPanel';
import AssetList from './AssetList';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const Dashboard: React.FC = () => {
  const [assets, setAssets] = useState<BioAsset[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAsset, setSelectedAsset] = useState<BioAsset | null>(null);
  const [isRealData, setIsRealData] = useState(false);

  // Load data on mount
  useEffect(() => {
    const fetchAssets = async () => {
      try {
        const response = await fetch('/bio_assets.json');
        if (response.ok) {
          const rawData = await response.json();
          
          // Validate data shape to prevent crashes
          if (Array.isArray(rawData) && rawData.length > 0) {
             const validData = rawData.filter((item: any) => 
                typeof item.lat === 'number' && 
                typeof item.lng === 'number' && 
                !isNaN(item.lat) && 
                !isNaN(item.lng)
             );

             if (validData.length > 0) {
                console.log(`Loaded ${validData.length} valid assets from pipeline.`);
                setAssets(validData);
                setIsRealData(true);
                return;
             }
          }
        }
      } catch (error) {
        console.log("Could not load real data pipeline output. Falling back to demo data.");
      }
      // Fallback
      setAssets(MOCK_ASSETS);
    };

    fetchAssets();
  }, []);

  // Filter logic
  const filteredAssets = useMemo(() => {
    if (!searchTerm) return assets;
    const lower = searchTerm.toLowerCase();
    // Limit results for performance if search is generic
    return assets.filter(a => a.search_index.includes(lower)).slice(0, 500); 
  }, [searchTerm, assets]);

  // Chart data preparation - Top 5 Sectors
  const chartData = useMemo(() => {
    const counts: {[key: string]: number} = {};
    // Use visible assets for dynamic charting, but cap for performance
    const dataset = filteredAssets.length > 2000 ? filteredAssets.slice(0, 2000) : filteredAssets;
    
    dataset.forEach(a => {
      // Clean sector name for cleaner chart labels
      const cleanSector = a.sector.split('/')[0]; 
      counts[cleanSector] = (counts[cleanSector] || 0) + a.waste_tons_yr;
    });
    
    return Object.keys(counts)
      .map(k => ({ name: k, value: counts[k] }))
      .sort((a,b) => b.value - a.value)
      .slice(0, 7); // Top 7 sectors
  }, [filteredAssets]);

  return (
    <div className="flex h-screen bg-nexus-900 text-gray-100 font-sans overflow-hidden">
      
      {/* Left Sidebar: Filters & List */}
      <div className="w-80 flex flex-col border-r border-nexus-700 bg-nexus-900 flex-shrink-0 z-10">
        <div className="p-4 border-b border-nexus-700">
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">
            <span className="text-nexus-accent">Bio</span>economy Nexus
          </h1>
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-400">EPA Excess Food Data</p>
            <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold border ${isRealData ? 'border-nexus-accent bg-nexus-accent/10 text-nexus-accent' : 'border-yellow-600 text-yellow-600'}`}>
                {isRealData ? 'LIVE PIPELINE' : 'DEMO MODE'}
            </span>
          </div>
        </div>
        
        <div className="p-4">
          <div className="relative">
             <input
                type="text"
                placeholder="Search (e.g., Tyson, CA, Dairy)"
                className="w-full bg-nexus-800 border border-nexus-700 text-white rounded px-3 py-2 pl-8 text-sm focus:outline-none focus:border-nexus-highlight"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
             />
             <svg className="w-4 h-4 absolute left-2.5 top-2.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
          </div>
        </div>

        <div className="flex-1 overflow-hidden px-4 pb-4">
            <AssetList assets={filteredAssets} onSelect={setSelectedAsset} />
        </div>
      </div>

      {/* Middle: Map & Analytics */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="p-6 space-y-6">
          
          {/* Stats Bar */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-nexus-800 p-4 rounded-lg border border-nexus-700 shadow-sm">
                <div className="text-gray-400 text-xs uppercase font-bold">Total Generators</div>
                <div className="text-2xl font-bold text-white mt-1">{filteredAssets.length.toLocaleString()}</div>
            </div>
            <div className="bg-nexus-800 p-4 rounded-lg border border-nexus-700 shadow-sm">
                <div className="text-gray-400 text-xs uppercase font-bold">Total Waste Potential</div>
                <div className="text-2xl font-bold text-nexus-accent mt-1">
                    {(filteredAssets.reduce((acc, curr) => acc + curr.waste_tons_yr, 0) / 1000).toLocaleString(undefined, {maximumFractionDigits: 1})}k <span className="text-sm text-gray-500">tons/yr</span>
                </div>
            </div>
            <div className="bg-nexus-800 p-4 rounded-lg border border-nexus-700 shadow-sm">
                <div className="text-gray-400 text-xs uppercase font-bold">Top Sector</div>
                <div className="text-xl font-bold text-nexus-highlight mt-1 truncate">
                    {chartData.length > 0 ? chartData[0].name : 'N/A'}
                </div>
            </div>
          </div>

          {/* Map Section */}
          <div className="bg-nexus-800 rounded-lg border border-nexus-700 p-1 shadow-lg">
             <BioMap assets={filteredAssets} onAssetSelect={setSelectedAsset} />
          </div>

          {/* Charts Section */}
          <div className="bg-nexus-800 rounded-lg border border-nexus-700 p-4 h-64 shadow-lg">
            <h3 className="text-gray-300 text-sm font-bold mb-4">Waste Generation by Sector (Top 7)</h3>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickFormatter={(val) => val.substring(0, 10)} />
                <YAxis stroke="#64748b" fontSize={10} />
                <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#fff' }}
                    itemStyle={{ color: '#fff' }}
                    cursor={{fill: '#334155', opacity: 0.4}}
                    formatter={(value: number) => value.toLocaleString() + " tons"}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={SectorColor[entry.name as keyof typeof SectorColor] || '#8884d8'} />
                    ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Right: AI Assistant */}
      <div className="w-96 flex-shrink-0 z-20 shadow-2xl">
        <ChatPanel assets={filteredAssets} />
      </div>

      {/* Detail Modal Overlay (if an asset is selected) */}
      {selectedAsset && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4" onClick={() => setSelectedAsset(null)}>
            <div className="bg-nexus-800 border border-nexus-700 rounded-xl max-w-lg w-full p-6 shadow-2xl transform scale-100 transition-transform" onClick={(e) => e.stopPropagation()}>
                <div className="flex justify-between items-start mb-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white pr-4">{selectedAsset.name}</h2>
                        <span className="text-nexus-highlight text-sm font-semibold">{selectedAsset.sector}</span>
                        {selectedAsset.sub_sector && <span className="text-gray-400 text-sm"> &bull; {selectedAsset.sub_sector}</span>}
                    </div>
                    <button onClick={() => setSelectedAsset(null)} className="text-gray-400 hover:text-white bg-nexus-900 rounded-full p-1">
                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-nexus-900 p-3 rounded border border-nexus-700">
                        <div className="text-gray-500 text-xs uppercase font-bold mb-1">Location</div>
                        <div className="text-white">{selectedAsset.city}, {selectedAsset.state}</div>
                        <div className="text-gray-400 text-sm font-mono">{selectedAsset.zip_code}</div>
                    </div>
                    <div className="bg-nexus-900 p-3 rounded border border-nexus-700">
                        <div className="text-gray-500 text-xs uppercase font-bold mb-1">Generation Rate</div>
                        <div className="text-nexus-accent font-mono text-xl">{selectedAsset.waste_tons_yr.toLocaleString()}</div>
                        <div className="text-gray-400 text-xs">Tons / Year</div>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button 
                        className="flex-1 bg-nexus-highlight hover:bg-blue-600 text-white py-2 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2"
                        onClick={() => window.open(`https://www.google.com/search?q=${encodeURIComponent(selectedAsset.name + " " + selectedAsset.city)}`, '_blank')}
                    >
                        <span>🔍</span> Google Search
                    </button>
                    <button 
                        className="flex-1 bg-nexus-700 hover:bg-nexus-600 text-white py-2 rounded text-sm font-medium transition-colors flex items-center justify-center gap-2"
                        onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${selectedAsset.lat},${selectedAsset.lng}`, '_blank')}
                    >
                         <span>📍</span> Open Maps
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;