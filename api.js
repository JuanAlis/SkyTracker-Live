// api.js

// Libreria para guardar las coordenadas del centro de cada continente
const continentCoordinates = {
europe: { lat: 43.5000, lon: 5.0000 },
namerica: { lat: 39.8283, lon: -98.5795 },
samerica: { lat: 4.6000, lon: -76.0000 },
asia: { lat: 35.6762, lon: 139.6503 }
};

// Exporto la funcion asincrona para usarla en el archivo principal (main)
export async function getPlanesByContinent(region) {
  const coords = continentCoordinates[region];
  
  try {
    console.log(`Buscando aviones en lat: ${coords.lat}, lon: ${coords.lon}...`);
    
    // URL directa a la API oficial (CERO proxies, vamos directos a la fuente)
    const url = `https://api.adsb.lol/v2/lat/${coords.lat}/lon/${coords.lon}/dist/250`;
    
    // Hago la peticion
    const response = await fetch(url);
    
    // Comprobamos que la respuesta es buena antes de leer el JSON
    if (!response.ok) {
      throw new Error(`El servidor devolvio un error: ${response.status}`);
    }
    
    const data = await response.json();
    
    // Los aviones estan en la propiedad ac. Si no hay nada devuelvo array vacio
    return data.ac || [];
    
  } catch (error) {
    console.error("Algo ha fallado con la API:", error);
    return []; 
  }
}


// Función para pedir los detalles de un avión concreto a la API de ADSBDB
export async function getPlaneDetails(hexCode) {
  try {
    console.log(`Buscando detalles para el avión: ${hexCode}...`);
    
    // Esta es la URL de la segunda API que me pasaste en la documentación
    const url = `https://api.adsbdb.com/v0/aircraft/${hexCode}`;
    
    const response = await fetch(url);
    
    // Si la base de datos no tiene info de este avión, devolvemos null para controlarlo luego
    if (!response.ok) {
      console.log("No hay datos de este avión en ADSBDB");
      return null;
    }
    
    const data = await response.json();
    
    // ADSBDB suele meter los datos dentro de un objeto llamado 'response' y luego 'aircraft'
    return data.response.aircraft;
    
  } catch (error) {
    console.error("Error al buscar detalles del avión:", error);
    return null;
  }
}