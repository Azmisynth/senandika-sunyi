const photos = {
  'demo-ubud': {
    source: require('../../assets/destinations/ubud-palace.jpg'),
    description: 'A carved gateway at Ubud Palace',
    subject: 'Ubud Palace',
    author: 'Jeong seolah',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://commons.wikimedia.org/wiki/File:Ubud_palace.jpg',
  },
  'demo-jalur-sawah': {
    source: require('../../assets/destinations/jatiluwih.jpg'),
    description: 'Layers of rice terraces at Jatiluwih, Bali',
    subject: 'Jatiluwih rice terraces',
    author: 'Globe-trotter',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    page: 'https://commons.wikimedia.org/wiki/File:Rice_terraces_in_Jatiluwih,_Tabanan_Regency,_Bali,_Indonesia.jpg',
  },
  jatiluwih: {
    source: require('../../assets/destinations/jatiluwih.jpg'),
    description: 'Layers of rice terraces at Jatiluwih, Bali',
    subject: 'Jatiluwih rice terraces',
    author: 'Globe-trotter',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    page: 'https://commons.wikimedia.org/wiki/File:Rice_terraces_in_Jatiluwih,_Tabanan_Regency,_Bali,_Indonesia.jpg',
  },
  'demo-rumah-tenun': {
    source: require('../../assets/destinations/bali-weaving.jpg'),
    description: 'A weaver working at a handloom in Bali',
    subject: 'Handloom weaving in Bali',
    author: 'CT Snow',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    page: 'https://commons.wikimedia.org/wiki/File:Weaving_in_Bali.jpg',
  },
  'demo-pasar-pagi': {
    source: require('../../assets/destinations/ubud-market.jpg'),
    description: 'A market scene in Ubud, Bali',
    subject: 'Ubud Market',
    author: 'tinofrey',
    license: 'Public domain',
    page: 'https://commons.wikimedia.org/wiki/File:Ubud_Bali_Indonesia_The_Market.jpg',
  },
};

export function getDestinationPhoto(slug) {
  return Object.hasOwn(photos, slug) ? photos[slug] : null;
}
