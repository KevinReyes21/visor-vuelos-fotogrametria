// 1. Crear el mapa en Mérida, zoom 12
const map = L.map('map').setView([21.0064, -89.7021], 12);
// 2. Base satelital de Esri
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
  attribution: 'Esri, Maxar, Earthstar Geographics',
  maxZoom: 19
}).addTo(map);

// 3. Color del polígono según su estado
function colorPorEstado(estado) {
  if (estado === 'Procesado') return '#22c55e';   // verde
  if (estado === 'En proceso') return '#eab308';  // amarillo
  return '#ef4444';                                // rojo, faltante
}

// 4. Mostrar los datos de un vuelo en el panel glass
function mostrarVuelo(p) {
  document.getElementById('vuelo-titulo').textContent = p.id;
  document.getElementById('vuelo-fecha').textContent = p.fecha;
  document.getElementById('vuelo-lugar').textContent = p.lugar;
  document.getElementById('vuelo-area').textContent = p.area_ha + ' ha';
  document.getElementById('vuelo-altura').textContent = p.altura_m + ' m';
  document.getElementById('vuelo-gsd').textContent = p.gsd_cm + ' cm/px';
  document.getElementById('vuelo-traslape').textContent = p.traslape_lon + ' / ' + p.traslape_lat;
  document.getElementById('vuelo-fotos').textContent = p.fotos;
  document.getElementById('vuelo-dron').textContent = p.dron;
  document.getElementById('vuelo-estado').textContent = p.estado;
  // Quitar el hidden, para que el panel se vea
  document.getElementById('panel-vuelo').hidden = false;
}
// 5. Cargar los vuelos desde vuelos.geojson
let vuelosData = null;
const capasPorId = {};

fetch('vuelos.geojson')
  .then(r => r.json())
  .then(data => {
    vuelosData = data;
    L.geoJSON(data, {
      style: (feature) => ({
        color: colorPorEstado(feature.properties.estado),
        weight: 2,
        fillColor: colorPorEstado(feature.properties.estado),
        fillOpacity: 0.25
      }),
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        capasPorId[p.id] = layer;
        layer.bindTooltip(p.id + ' · ' + p.estado);
        layer.on('click', () => {
          mostrarVuelo(p);
          map.fitBounds(layer.getBounds());
        });
      }
    }).addTo(map);
  });

// 6. Buscador: al escribir el ID y dar Enter, ir a ese vuelo
document.getElementById('buscar-vuelo').addEventListener('change', (e) => {
  const id = e.target.value.trim().toUpperCase();
  const layer = capasPorId[id];
  if (!layer) return;
  const p = vuelosData.features.find(f => f.properties.id === id).properties;
  mostrarVuelo(p);
  map.fitBounds(layer.getBounds());
});
// 7. Estadísticas generales
function dibujarPastel(procesados, enProceso, faltantes) {
  const canvas = document.getElementById('grafica-pastel');
  const ctx = canvas.getContext('2d');
  const total = procesados + enProceso + faltantes;
  if (total === 0) return;

  canvas.width = 200;
  canvas.height = 200;

  const datos = [
    { valor: procesados, color: '#22c55e' },  // verde
    { valor: enProceso, color: '#eab308' },   // amarillo
    { valor: faltantes, color: '#ef4444' }    // rojo
  ];

  let anguloInicio = -Math.PI / 2;
  datos.forEach(d => {
    if (d.valor === 0) return;
    const angulo = (d.valor / total) * Math.PI * 2;
    const anguloMedio = anguloInicio + angulo / 2;

    // Dibujar la rebanada
    ctx.beginPath();
    ctx.moveTo(100, 100);
    ctx.arc(100, 100, 90, anguloInicio, anguloInicio + angulo);
    ctx.closePath();
    ctx.fillStyle = d.color;
    ctx.fill();

    // Porcentaje en el centro de la rebanada
    const porcentaje = Math.round((d.valor / total) * 100);
    const x = 100 + Math.cos(anguloMedio) * 55;
    const y = 100 + Math.sin(anguloMedio) * 55;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px system-ui, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(porcentaje + '%', x, y);

    anguloInicio += angulo;
  });
}

document.getElementById('btn-estadisticas').addEventListener('click', () => {
  const panel = document.getElementById('panel-estadisticas');

  // Si ya está visible, ocultarlo y salir
  if (!panel.hidden) {
    panel.hidden = true;
    return;
  }

  if (!vuelosData) return;

  // Contar por estado
  let procesados = 0, enProceso = 0, faltantes = 0;
  vuelosData.features.forEach(f => {
    if (f.properties.estado === 'Procesado') procesados++;
    else if (f.properties.estado === 'En proceso') enProceso++;
    else faltantes++;
  });

  // Poner los 3 números en el panel
  document.getElementById('stat-procesados').textContent = procesados;
  document.getElementById('stat-proceso').textContent = enProceso;
  document.getElementById('stat-faltantes').textContent = faltantes;

  // Dibujar la gráfica de pastel con porcentajes
  dibujarPastel(procesados, enProceso, faltantes);

  // Mostrar el panel de estadísticas y ocultar el del vuelo
  panel.hidden = false;
  document.getElementById('panel-vuelo').hidden = true;
});