/**
 * Photos from Unsplash (free under the Unsplash License, https://unsplash.com/license).
 * For a real deployment, download them into /public and serve them yourself.
 */
const unsplash = (id, w = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&q=70`

export const photos = {
  amritsar: {
    id: 'photo-1721770741557-6950b1e793e8',
    alt: 'The Golden Temple in Amritsar reflected in the sarovar',
    credit: 'Gagan Gill',
    href: 'https://unsplash.com/photos/02PC-OsBFRc',
  },
  chandigarh: {
    id: 'photo-1697308539769-100c311d54d8',
    alt: 'Colourful modernist columns in Chandigarh',
    credit: 'Ankit Pai N',
    href: 'https://unsplash.com/photos/qQiXZ0X685g',
  },
  delhi: {
    id: 'photo-1538227892230-2d7b46b9cb20',
    alt: 'India Gate in New Delhi at dusk',
    credit: 'Parij Borgohain',
    href: 'https://unsplash.com/photos/4gs_u4O8Zho',
  },
  punjab: {
    id: 'photo-1598519102179-6547728a67b1',
    alt: 'Green fields in rural Punjab',
    credit: 'Maninder Sidhu',
    href: 'https://unsplash.com/photos/pQIj3ZDic_M',
  },
  delhiRoad: {
    id: 'photo-1592639296346-560c37a0f711',
    alt: 'Auto rickshaws on a wide avenue in New Delhi',
    credit: 'Laurentiu Morariu',
    href: 'https://unsplash.com/photos/8XZTZIfuNrM',
  },
}

/** Bus exterior and interior demo photos (seeded on the backend), credited in the footer and photo viewer. */
export const busPhotoCredits = [
  { credit: 'Bernd Dittrich', href: 'https://unsplash.com/photos/EYHOD15CmgY' },
  { credit: 'Nicholas Ng', href: 'https://unsplash.com/photos/bXVkd4dDiNU' },
  { credit: 'Al Soot', href: 'https://unsplash.com/photos/HG_iTIL3V24' },
  { credit: 'Lucie Perrin', href: 'https://unsplash.com/photos/OCGcyf7I3R4' },
  { credit: 'E', href: 'https://unsplash.com/photos/fs7qyRuGOGw' },
  { credit: 'khanh ngo', href: 'https://unsplash.com/photos/1ijJXP5tDaw' },
]

export const photoUrl = (key, w) => unsplash(photos[key].id, w)

const cityPhoto = {
  Amritsar: 'amritsar',
  Chandigarh: 'chandigarh',
  Kharar: 'chandigarh',
  Delhi: 'delhi',
  Panipat: 'delhiRoad',
  Karnal: 'delhiRoad',
  Ambala: 'delhiRoad',
}

/** Best photo for a city; Punjab farmland for everywhere else on the network. */
export const photoForCity = (city) => cityPhoto[city] || 'punjab'
