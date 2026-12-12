export default {
  id: 'ferrum', name: 'Ferrum', blurb: 'A tidally locked industrial scrapworld haunted by autonomous salvage drones.', palette: { ground:'#2a221f', path:'#4a3d35', water:'#382012', accent:'#f59e0b', sky:'#140f0d' },
  enemies: ['scrap-mite', 'volt-hauler', 'emp-walker', 'foundry-dreadnought'], hazards: ['magnetic-storm'], orbit: { index:7, distance:0.6, angle:0.3, size:0.94, colour:'#d97706' }, unlock: 'outer-relay-jump',
  hazardDefs: { 'magnetic-storm': { name:'Magnetic Storm', initialDelay:20, onUpdate(hazard,dt,api){ hazard.state.timer=(hazard.state.timer||26)-dt;if(hazard.state.timer<=0){hazard.state.timer=26;for(const tower of api.world.towers){if(['energy','cryo'].includes(tower.stats.damageType))api.disableTower(tower,4.5);}api.emit('hazard:triggered',{name:'Magnetic Storm',message:'Magnetic Storm — unprotected energy and cryo towers are disabled.'});} } } },
  drawTerrain(ctx,grid,palette,rng){ for(let i=0;i<30;i++){ctx.fillStyle='rgba(255,255,255,.035)';ctx.fillRect(rng.range(0,grid[0].length),rng.range(0,grid.length),rng.range(.08,.25),rng.range(.08,.25));} },
  visual: { motif: 'industrial', terrainProfile: 'scrap-foundry', decorationDensity: 0.64, atmosphere: '#f59e0b', bands: ['orbital scrap arcs', 'foundry haze', 'terminator shadow'], anomaly: 'magnetic derelict field' },
};
