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
  jallianwala: {
    id: 'photo-1644406733884-f90d90af8bc8',
    alt: 'Jallianwala Bagh memorial in Amritsar',
    credit: 'Anjali Lokhande',
    href: 'https://unsplash.com/photos/xgfevlOEh0Q',
  },
  // Wikimedia Commons photos (CC BY-SA 4.0), served at the requested width through Special:FilePath
  bathinda: {
    url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Qila_Mubarak_In_2015.jpg',
    alt: 'Qila Mubarak fort in Bathinda',
    credit: 'Nitin544',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Qila_Mubarak_In_2015.jpg',
  },
  pathankot: {
    url: 'https://commons.wikimedia.org/wiki/Special:FilePath/Ranjit_sagar_dam_lake.jpg',
    alt: 'Ranjit Sagar lake near Pathankot',
    credit: 'Raghbirkhanna',
    license: 'CC BY-SA 4.0',
    href: 'https://commons.wikimedia.org/wiki/File:Ranjit_sagar_dam_lake.jpg',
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
  { credit: 'Auto Click India', href: 'https://www.pexels.com/photo/luxury-seabird-coach-bus-for-comfortable-travel-29586609/' },
  { credit: 'Trishik Bose', href: 'https://www.pexels.com/photo/orange-odisha-government-bus-on-city-street-35362812/' },
  { credit: 'Siddharth', href: 'https://unsplash.com/photos/ubxqlmH3bFk' },
  { credit: 'Faris Mohammed', href: 'https://unsplash.com/photos/vNeB9rkPLQ4' },
  { credit: 'Safi Erneste', href: 'https://www.pexels.com/photo/seats-in-bus-18029608/' },
  { credit: 'Александр Лич', href: 'https://www.pexels.com/photo/seats-in-a-bus-24738022/' },
  { credit: 'Al Soot', href: 'https://unsplash.com/photos/HG_iTIL3V24' },
  { credit: 'khanh ngo', href: 'https://unsplash.com/photos/1ijJXP5tDaw' },
]

export const photoUrl = (key, w = 1200) => (photos[key].url ? `${photos[key].url}?width=${w}` : unsplash(photos[key].id, w))

const cityPhoto = {
  Amritsar: 'amritsar',
  Chandigarh: 'chandigarh',
  Kharar: 'chandigarh',
  Delhi: 'delhi',
  Panipat: 'delhiRoad',
  Karnal: 'delhiRoad',
  Ambala: 'delhiRoad',
  Bathinda: 'bathinda',
  Pathankot: 'pathankot',
}

/** Best photo for a city; Punjab farmland for everywhere else on the network. */
export const photoForCity = (city) => cityPhoto[city] || 'punjab'
