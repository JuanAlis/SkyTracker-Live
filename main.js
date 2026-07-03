// main.js

// Me traigo las dos funciones de la API
import { getPlanesByContinent, getPlaneDetails } from './api.js';

// Configuracion inicial del mapa
const mapStyleUrl = 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json';

const map = new maplibregl.Map({
  container: 'map',
  style: mapStyleUrl,
  center: [2.1734, 41.3851], // Empieza en Barcelona
  zoom: 3
});

// Botones de zoom
map.addControl(new maplibregl.NavigationControl(), 'top-right');
console.log('Mapa listo');

// Guardo la sabana de carga y su texto
const mapOverlay = document.getElementById('map-overlay');
const overlayText = document.getElementById('overlay-text');

// Guardo la ventanita del modal y sus partes
const planeModal = document.getElementById('plane-modal');
const closeModalBtn = document.getElementById('close-modal');
const modalContent = document.getElementById('modal-content');

// Cierro el modal al hacer clic en la X
closeModalBtn.addEventListener('click', () => {
  planeModal.classList.add('hidden');
});

// Listas y variables para controlar el radar
let currentMarkers = [];
let currentRefreshInterval = null;

// Selecciono los botones y los recorro para ponerles el evento
const continentButtons = document.querySelectorAll('#continent-buttons button');

continentButtons.forEach((button) => {
  button.addEventListener('click', async (event) => {
    
    // Saco el continente del boton pulsado
    const region = event.target.dataset.region; 
    
    // Si habia un temporizador de otro continente, lo apago para que no se pisen
    if (currentRefreshInterval) {
      clearInterval(currentRefreshInterval);
    }
    
    // Borro los aviones viejos del mapa
    currentMarkers.forEach(marker => marker.remove());
    currentMarkers = []; 

    // Enseño la sabana para que el usuario sepa que esta cargando
    mapOverlay.classList.remove('hidden');
    overlayText.textContent = 'Descargando datos del radar... ⏳';
    
    // Bandera para saber si es la primera vez que pido datos
    let isFirstLoad = true;

    // Meto la logica en una funcion para poder repetirla cada 10 segundos
    async function updateRadar() {
      // Pido los aviones
      const planesData = await getPlanesByContinent(region);
      
      // Limpio el "fotograma" anterior
      currentMarkers.forEach(marker => marker.remove());
      currentMarkers = []; 
      
      // Solo muevo la camara la primera vez, si no seria un mareo cada 10 seg
      if (isFirstLoad && planesData.length > 0) {
        const primerAvion = planesData.find(p => p.lat && p.lon);
        if (primerAvion) {
          map.flyTo({
            center: [primerAvion.lon, primerAvion.lat],
            zoom: 4,
            essential: true
          });
        }
        isFirstLoad = false;
      }

      // Dibujo los aviones que me han llegado
      planesData.forEach(plane => {
        if (plane.lat && plane.lon) {
          
          // Creo el emoji del avion con JS a pelo
          const iconoAvion = document.createElement('div');
          iconoAvion.innerHTML = '✈️'; // Todavia no se que thacer que se imprima en la dirección hacia la que se dirije
          iconoAvion.style.fontSize = '24px';
          iconoAvion.style.cursor = 'pointer'; 
          
          // Truco: le pongo pointer-events auto para asegurar que el navegador detecte el raton
          iconoAvion.style.pointerEvents = 'auto'; 
          
          

          // Le pongo la oreja al avion para cuando le hagan clic
          iconoAvion.addEventListener('click', async (e) => {
            
            // Con esto evito que el mapa se crea que he hecho clic en el fondo y me robe el evento
            e.stopPropagation();
            
            // Abro el modal y pongo texto de carga
            planeModal.classList.remove('hidden');
            modalContent.innerHTML = '<p class="text-center text-gray-500 animate-pulse">Cargando datos de la base de datos... ⏳</p>';
            
            // Le paso la matricula (hex) del avion a la segunda API
            const details = await getPlaneDetails(plane.hex);
            
            // Si la API me devuelve datos, los pinto cruzando la info de ambas APIs
            if (details) {
              modalContent.innerHTML = `
                <p><strong>✈️ Modelo:</strong> ${details.type || 'Desconocido'}</p>
                <p><strong>🏢 Aerolínea/Dueño:</strong> ${details.registered_owner || 'Privado'}</p>
                <p><strong>🏳️ Matrícula:</strong> ${details.registration || 'N/A'}</p>
                <p><strong>🌍 Altitud actual:</strong> ${plane.alt_geom || plane.alt_baro || '0'} pies</p>
                <p><strong>💨 Velocidad:</strong> ${plane.gs || '0'} nudos</p>
              `;
            } else {
              // Si la base de datos no lo conoce
              modalContent.innerHTML = `
                <p class="text-red-500 text-center font-semibold">
                  ⚠️ Información clasificada o no disponible en la base de datos pública.
                </p>
                <p class="text-sm text-gray-500 mt-4 text-center">
                  Pero sabemos que vuela a ${plane.alt_geom || plane.alt_baro || '0'} pies de altura.
                </p>
              `;
            }
          });

          // Pego el avioncito ya configurado en el mapa
          const marker = new maplibregl.Marker({ element: iconoAvion }) 
            .setLngLat([plane.lon, plane.lat])
            .addTo(map);
            
          // Me lo guardo en la lista para poder borrarlo despues
          currentMarkers.push(marker);
        }
      });

      // Ya he terminado de pintar, escondo la sabana
      mapOverlay.classList.add('hidden');
    }

    // Arranco la busqueda ya mismo
    await updateRadar();
    
    // Le digo a JS que repita la funcion cada 10 segundos (10000 ms)
    currentRefreshInterval = setInterval(updateRadar, 10000);

  });
});