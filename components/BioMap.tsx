import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { feature } from 'topojson-client';
import { BioAsset, SectorColor } from '../types';

interface BioMapProps {
  assets: BioAsset[];
  onAssetSelect: (asset: BioAsset) => void;
}

const BioMap: React.FC<BioMapProps> = ({ assets, onAssetSelect }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [usData, setUsData] = useState<any>(null);
  const [tooltip, setTooltip] = useState<{x: number, y: number, content: BioAsset} | null>(null);

  // Performance optimization: Only render top N assets on the map to prevent DOM freeze
  // In production, this would use WebGL (deck.gl) or Canvas for 10k+ points.
  // For SVG D3, 2000 is a safe upper limit for responsiveness.
  const visibleAssets = useMemo(() => {
    return assets.slice(0, 2000); 
  }, [assets]);

  // Fetch US TopoJSON
  useEffect(() => {
    fetch('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json')
      .then(response => response.json())
      .then(data => {
        const states = feature(data, data.objects.states);
        setUsData(states);
      });
  }, []);

  // Draw Map
  useEffect(() => {
    if (!usData || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = svgRef.current.clientWidth;
    const height = 500; // Fixed height for map area

    // Clear previous
    svg.selectAll("*").remove();

    // Projection
    const projection = d3.geoAlbersUsa()
      .translate([width / 2, height / 2])
      .scale(width * 1.1); // Adjust scale based on width

    const path = d3.geoPath().projection(projection);

    // Draw States
    svg.append("g")
      .selectAll("path")
      .data(usData.features)
      .enter()
      .append("path")
      .attr("d", path as any)
      .attr("fill", "#1e293b")
      .attr("stroke", "#334155")
      .attr("stroke-width", 1);

    // Draw Points
    svg.append("g")
      .selectAll("circle")
      .data(visibleAssets)
      .enter()
      .append("circle")
      .attr("cx", (d) => {
        const coords = projection([d.lng, d.lat]);
        return coords ? coords[0] : -100; // Hide if outside projection
      })
      .attr("cy", (d) => {
        const coords = projection([d.lng, d.lat]);
        return coords ? coords[1] : -100;
      })
      .attr("r", (d) => Math.min(Math.sqrt(d.waste_tons_yr) / 5 + 2, 8)) // Cap radius size
      .attr("fill", (d) => SectorColor[d.sector as keyof typeof SectorColor] || "#fff")
      .attr("opacity", 0.6)
      .attr("stroke", "#fff")
      .attr("stroke-width", 0.5)
      .attr("cursor", "pointer")
      .on("mouseover", (event, d) => {
        setTooltip({
            x: event.pageX,
            y: event.pageY,
            content: d
        });
        d3.select(event.currentTarget).attr("stroke", "#fff").attr("stroke-width", 2).attr("opacity", 1).attr("r", 8);
      })
      .on("mouseout", (event, d) => {
        setTooltip(null);
        d3.select(event.currentTarget)
            .attr("stroke", "#fff")
            .attr("stroke-width", 0.5)
            .attr("opacity", 0.6)
            .attr("r", Math.min(Math.sqrt(d.waste_tons_yr) / 5 + 2, 8));
      })
      .on("click", (event, d) => {
          onAssetSelect(d);
      });

  }, [usData, visibleAssets]); // Re-render when data changes

  return (
    <div className="relative w-full h-[500px] bg-nexus-900 rounded-lg overflow-hidden shadow-xl border border-nexus-700">
      <svg ref={svgRef} className="w-full h-full" viewBox={`0 0 ${svgRef.current?.clientWidth || 800} 500`}></svg>
      
      {/* Tooltip */}
      {tooltip && (
        <div 
          className="absolute z-50 bg-nexus-800 text-white p-3 rounded-lg shadow-2xl border border-nexus-700 pointer-events-none text-sm w-64"
          style={{ top: tooltip.y - 520, left: tooltip.x - 300 }} // Offset logic for demo
        >
          <div className="font-bold text-nexus-highlight">{tooltip.content.name}</div>
          <div className="text-xs text-gray-400">{tooltip.content.city}, {tooltip.content.state}</div>
          <div className="mt-1 flex justify-between">
             <span>Waste:</span>
             <span className="font-mono text-nexus-accent">{tooltip.content.waste_tons_yr.toLocaleString()} tons</span>
          </div>
          <div className="text-xs mt-1 italic text-gray-500">{tooltip.content.sector}</div>
        </div>
      )}

      {/* Legend Overlay */}
      <div className="absolute bottom-4 right-4 bg-nexus-900/90 p-3 rounded border border-nexus-700 text-xs text-gray-300 pointer-events-none">
        <h4 className="font-bold mb-2 text-white">Sectors</h4>
        {Object.entries(SectorColor).map(([sector, color]) => (
            <div key={sector} className="flex items-center mb-1">
                <span className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: color }}></span>
                {sector}
            </div>
        ))}
        {assets.length > 2000 && (
            <div className="mt-2 text-[10px] text-gray-500 italic border-t border-gray-700 pt-1">
                Showing top 2,000 of {assets.length.toLocaleString()} assets
            </div>
        )}
      </div>
    </div>
  );
};

export default BioMap;