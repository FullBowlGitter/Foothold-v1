export default {
  id: 'mycelia', name: 'Mycelia', blurb: 'A violet fungal megacanopy that grows back over every footprint.', palette: { ground:'#2a1630', path:'#4e2d4f', water:'#1e2c1a', accent:'#a3e635', sky:'#110814' },
  enemies: ['sporeling-pod', 'blight-leech', 'cap-goliath', 'mycelial-overmind'], hazards: ['spore-creep'], orbit: { index:6, distance:0.44, angle:-1.4, size:0.96, colour:'#c026d3' }, unlock: 'outer-relay-jump',
  hazardDefs: { 'spore-creep': { name:'Spore Creep', initialDelay:20, onUpdate(hazard,dt,api){ hazard.state.timer=(hazard.state.timer||14)-dt;if(hazard.state.timer<=0){hazard.state.timer=14;for(let y=0;y<api.world.rows;y++){for(let x=0;x<api.world.cols;x++){if(api.world.isTileFreeForHazard(x,y)&&api.rng()<.08){api.toggleDynamicBlock(x,y,true);break;}}}api.emit('hazard:triggered',{name:'Spore Creep',message:'Spore Creep spreads across the battlefield.'});} } } },
  drawTerrain(ctx,grid,palette,rng){ for(let i=0;i<30;i++){ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(rng.range(0,grid[0].length),rng.range(0,grid.length),rng.range(.08,.25),rng.range(.08,.25));} },
  visual: { motif: 'fungus', terrainProfile: 'violet-hyphae', decorationDensity: 0.7, atmosphere: '#c026d3', bands: ['spore belts', 'mycelial rifts', 'bioluminescent canopies'], anomaly: 'overmind resonance bloom' },
};
