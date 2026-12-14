const portrait = id => ({id: String(id), x: 50, y: 27})
const centered = id => ({id: String(id), x: 50, y: 50})
const look = (chapterId, id) => ({chapterId, photo: portrait(id)})

export const seedBook = {
  id: 'winter-2026',
  brand: 'MORE SURE | 默许视觉',
  season: 'Autumn / Winter 2026',
  studio: 'Three sets for a winter wardrobe. A house drawn in chalk, a sky of paper stars and a village small enough to hold in one hand.',
  snow: true,
  music: '/first-snow.m4a',
  chapters: [
    {
      id: 'snow',
      template: 'editorial',
      name: 'First Snow',
      cover: {id: '34', x: 49, y: 26},
      postcard: centered(53),
      images: [
        portrait(40), portrait(39), portrait(32), centered(45), centered(52), centered(44),
        portrait(37), portrait(42), portrait(48), portrait(43), portrait(47),
      ],
      heading: 'Ivory',
      item: '',
      copy: 'A village in miniature, a dusting of snow. Soft ivory knits meet the first blue light of a winter morning.',
      detail: 'A small house fits into the palm of a hand. A braid, a line of trees and a wool collar shift the scale of this winter landscape.',
    },
    {
      id: 'stars',
      template: 'campaign',
      name: 'After Dark',
      cover: {id: '23', x: 45, y: 12},
      postcard: centered(23),
      images: [
        portrait(20), portrait(18), portrait(19), portrait(22), centered(23), portrait(26),
        portrait(27), portrait(21), {id: '24', x: 50, y: 60}, centered(28),
      ],
      heading: 'Studies in Light',
      item: 'DRESS',
      copy: 'A line of brass buttons picks up the light. Against the blue of the set, the dress almost disappears into the night.',
      detail: 'A high collar, short sleeves and a dropped waist. The pleated skirt opens with each step, then falls back into a straight line.',
    },
    {
      id: 'house',
      template: 'campaign',
      name: 'Chalk House',
      cover: {id: '15', x: 50, y: 12},
      postcard: centered(14),
      images: [
        portrait(4), portrait(2), portrait(3), portrait(5), centered(15), portrait(16),
        portrait(6), portrait(8), {id: '10', x: 50, y: 60}, centered(1),
      ],
      heading: 'Studies in Red',
      item: 'SKIRT',
      copy: 'One white line draws a house on the green wall. A red skirt and scattered dots of light bring the room to life.',
      detail: 'A short hem in bright red, dotted with white. A fine black knit and a pair of narrow heels keep the silhouette spare.',
    },
  ],
  gallery: [
    look('house', 4), look('stars', 18), look('snow', 40), look('stars', 20), look('house', 2),
    look('stars', 21), look('snow', 39), look('house', 17), look('snow', 52), look('stars', 27),
    look('snow', 43), look('house', 8), look('stars', 26), look('snow', 31), look('house', 5),
  ],
}
