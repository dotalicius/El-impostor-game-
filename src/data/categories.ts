export interface Category {
  id: number
  name: string
  words: string[]
}

export const categories: Category[] = [
  {
    id: 1,
    name: 'Animales',
    words: ['León', 'Elefante', 'Tigre', 'Jirafa', 'Cebra', 'Hipopótamo', 'Rinoceronte', 'Gorila', 'Chimpancé', 'Panda']
  },
  {
    id: 2,
    name: 'Países',
    words: ['España', 'Francia', 'Italia', 'Alemania', 'Japón', 'Brasil', 'México', 'Argentina', 'Canadá', 'Australia']
  },
  {
    id: 3,
    name: 'Comida',
    words: ['Pizza', 'Hamburguesa', 'Sushi', 'Tacos', 'Pasta', 'Paella', 'Ramen', 'Curry', 'Tacos', 'Burrito']
  },
  {
    id: 4,
    name: 'Deportes',
    words: ['Fútbol', 'Baloncesto', 'Tenis', 'Natación', 'Ciclismo', 'Atletismo', 'Boxeo', 'Voleibol', 'Rugby', 'Golf']
  },
  {
    id: 5,
    name: 'Profesiones',
    words: ['Médico', 'Profesor', 'Ingeniero', 'Chef', 'Piloto', 'Bombero', 'Policía', 'Arquitecto', 'Abogado', 'Diseñador']
  },
  {
    id: 6,
    name: 'Películas',
    words: ['Titanic', 'Avatar', 'Matrix', 'Inception', 'Gladiator', 'Forrest Gump', 'Pulp Fiction', 'The Godfather', 'Interstellar', 'The Dark Knight']
  },
  {
    id: 7,
    name: 'Instrumentos Musicales',
    words: ['Guitarra', 'Piano', 'Violín', 'Batería', 'Flauta', 'Saxofón', 'Trompeta', 'Arpa', 'Acordeón', 'Ukelele']
  },
  {
    id: 8,
    name: 'Colores',
    words: ['Rojo', 'Azul', 'Verde', 'Amarillo', 'Naranja', 'Morado', 'Rosa', 'Negro', 'Blanco', 'Gris']
  },
  {
    id: 9,
    name: 'Frutas',
    words: ['Manzana', 'Plátano', 'Naranja', 'Fresa', 'Uva', 'Mango', 'Piña', 'Kiwi', 'Melón', 'Sandía']
  },
  {
    id: 10,
    name: 'Transporte',
    words: ['Coche', 'Avión', 'Barco', 'Tren', 'Bicicleta', 'Motocicleta', 'Helicóptero', 'Submarino', 'Autobús', 'Metro']
  },
  {
    id: 11,
    name: 'Tecnología',
    words: ['Computadora', 'Smartphone', 'Tablet', 'Smartwatch', 'Drone', 'Robot', 'Inteligencia Artificial', 'Realidad Virtual', 'Blockchain', 'Criptomoneda']
  },
  {
    id: 12,
    name: 'Clima',
    words: ['Soleado', 'Lluvioso', 'Nublado', 'Ventoso', 'Tormenta', 'Nieve', 'Niebla', 'Calor', 'Frío', 'Huracán']
  },
  {
    id: 13,
    name: 'Edificios',
    words: ['Casa', 'Rascacielos', 'Castillo', 'Iglesia', 'Hospital', 'Escuela', 'Museo', 'Biblioteca', 'Aeropuerto', 'Estadio']
  },
  {
    id: 14,
    name: 'Hobbies',
    words: ['Lectura', 'Pintura', 'Fotografía', 'Cocina', 'Jardinería', 'Música', 'Deportes', 'Viajar', 'Videojuegos', 'Cine']
  },
  {
    id: 15,
    name: 'Ropa',
    words: ['Camisa', 'Pantalón', 'Vestido', 'Zapatos', 'Gorra', 'Bufanda', 'Guantes', 'Chaqueta', 'Falda', 'Corbata']
  },
  {
    id: 16,
    name: 'Cuerpo Humano',
    words: ['Cabeza', 'Brazo', 'Pierna', 'Mano', 'Pie', 'Ojo', 'Oreja', 'Nariz', 'Boca', 'Corazón']
  },
  {
    id: 17,
    name: 'Naturaleza',
    words: ['Montaña', 'Río', 'Océano', 'Bosque', 'Desierto', 'Volcán', 'Cascada', 'Lago', 'Isla', 'Playa']
  },
  {
    id: 18,
    name: 'Emociones',
    words: ['Felicidad', 'Tristeza', 'Enojo', 'Miedo', 'Sorpresa', 'Amor', 'Ansiedad', 'Calma', 'Emoción', 'Nostalgia']
  },
  {
    id: 19,
    name: 'Tiempo',
    words: ['Segundo', 'Minuto', 'Hora', 'Día', 'Semana', 'Mes', 'Año', 'Década', 'Siglo', 'Milenio']
  },
  {
    id: 20,
    name: 'Objetos del Hogar',
    words: ['Silla', 'Mesa', 'Cama', 'Sofá', 'Lámpara', 'Espejo', 'Ventana', 'Puerta', 'Televisión', 'Refrigerador']
  }
]

export function getRandomCategory(): Category {
  return categories[Math.floor(Math.random() * categories.length)]
}

export function getRandomWord(category: Category): string {
  return category.words[Math.floor(Math.random() * category.words.length)]
}

