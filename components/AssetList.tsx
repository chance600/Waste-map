import React from 'react';
import { BioAsset, SectorColor } from '../types';

interface AssetListProps {
  assets: BioAsset[];
  onSelect: (asset: BioAsset) => void;
}

const AssetList: React.FC<AssetListProps> = ({ assets, onSelect }) => {
  return (
    <div className="overflow-auto h-full pr-2">
      <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-3 sticky top-0 bg-nexus-900 py-2">
        Top Generators ({assets.length})
      </h3>
      <div className="space-y-2">
        {assets.map(asset => (
          <div 
            key={asset.id} 
            onClick={() => onSelect(asset)}
            className="bg-nexus-800 hover:bg-nexus-700 p-3 rounded cursor-pointer border border-transparent hover:border-nexus-highlight transition-all group"
          >
            <div className="flex justify-between items-start mb-1">
                <h4 className="text-white font-medium text-sm group-hover:text-nexus-highlight truncate pr-2">{asset.name}</h4>
                <div 
                    className="w-2 h-2 rounded-full flex-shrink-0 mt-1" 
                    style={{ backgroundColor: SectorColor[asset.sector as keyof typeof SectorColor] || '#ccc' }}
                    title={asset.sector}
                />
            </div>
            <p className="text-xs text-gray-400">{asset.city}, {asset.state}</p>
            <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-gray-500">{asset.sector}</span>
                <span className="text-nexus-accent font-mono">{asset.waste_tons_yr.toLocaleString()} t/y</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AssetList;
