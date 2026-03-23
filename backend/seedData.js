const MAYOR_NAMES = [
  'Aarav Patel',
  'Mei Tanaka',
  'Leila Haddad',
  'Lukas Weber',
  'Camille Moreau',
  'Sofia Bennett',
  'Mateo Costa',
  'Noah Sinclair',
  'Yuki Sato',
  'Anaya Menon',
  'Claire Dubois',
  'Julian Fischer',
  'Gabriela Silva',
  'Liam Fraser',
  'Rina Mori',
  'Daniel Mercer'
];

const CONTINENT_SPECS = [
  {
    continentName: 'Africa',
    areaSqKm: 30370000,
    bounds: [[-35, -18], [38, 52]],
    populationScale: 0.92,
    areaScale: 1.05,
    countries: [
      {
        countryName: 'Nigeria',
        capital: 'Abuja',
        populationScale: 1.2,
        states: [
          { stateName: 'Lagos State', capital: 'Ikeja', majorCity: 'Badagry' },
          { stateName: 'Kano State', capital: 'Kano', majorCity: 'Wudil' }
        ]
      },
      {
        countryName: 'Egypt',
        capital: 'Cairo',
        populationScale: 1.08,
        states: [
          { stateName: 'Cairo Governorate', capital: 'Cairo', majorCity: 'Helwan' },
          { stateName: 'Alexandria Governorate', capital: 'Alexandria', majorCity: 'Borg El Arab' }
        ]
      },
      {
        countryName: 'South Africa',
        capital: 'Pretoria',
        populationScale: 0.96,
        states: [
          { stateName: 'Gauteng', capital: 'Johannesburg', majorCity: 'Pretoria' },
          { stateName: 'Western Cape', capital: 'Cape Town', majorCity: 'George' }
        ]
      },
      {
        countryName: 'Kenya',
        capital: 'Nairobi',
        populationScale: 0.82,
        states: [
          { stateName: 'Nairobi County', capital: 'Nairobi', majorCity: 'Thika' },
          { stateName: 'Mombasa County', capital: 'Mombasa', majorCity: 'Kilifi' }
        ]
      },
      {
        countryName: 'Morocco',
        capital: 'Rabat',
        populationScale: 0.78,
        states: [
          { stateName: 'Casablanca Settat', capital: 'Casablanca', majorCity: 'Settat' },
          { stateName: 'Rabat Sale Kenitra', capital: 'Rabat', majorCity: 'Sale' }
        ]
      }
    ]
  },
  {
    continentName: 'Antarctica',
    areaSqKm: 14000000,
    bounds: [[-90, -180], [-60, 180]],
    populationScale: 0.05,
    areaScale: 0.8,
    countries: [
      {
        countryName: 'Aurora Territory',
        capital: 'Aurora Base',
        populationScale: 0.9,
        states: [
          { stateName: 'Coastal Science Zone', capital: 'Aurora Point', majorCity: 'Icehaven' },
          { stateName: 'Interior Science Zone', capital: 'Polar Ridge', majorCity: 'Summit Camp' }
        ]
      },
      {
        countryName: 'Ross Territory',
        capital: 'McMurdo Station',
        populationScale: 1.0,
        states: [
          { stateName: 'McMurdo Research Zone', capital: 'McMurdo Station', majorCity: 'Observation Point' },
          { stateName: 'Transantarctic Zone', capital: 'South Pole Station', majorCity: 'Ross Plateau Camp' }
        ]
      },
      {
        countryName: 'Weddell Territory',
        capital: 'Halley Station',
        populationScale: 0.88,
        states: [
          { stateName: 'Ice Shelf Zone', capital: 'Halley Station', majorCity: 'Brunt Camp' },
          { stateName: 'Inland Survey Zone', capital: 'Weddell Ridge', majorCity: 'Polar Haven' }
        ]
      },
      {
        countryName: 'Peninsula Territory',
        capital: 'Rothera Station',
        populationScale: 0.94,
        states: [
          { stateName: 'Coastal Peninsula Zone', capital: 'Rothera Station', majorCity: 'Adelaide Point' },
          { stateName: 'Glacial Interior Zone', capital: 'Palmer Ridge', majorCity: 'Snowfall Camp' }
        ]
      },
      {
        countryName: 'East Antarctica Territory',
        capital: 'Davis Station',
        populationScale: 0.92,
        states: [
          { stateName: 'Davis Coastal Zone', capital: 'Davis Station', majorCity: 'Ingrid Point' },
          { stateName: 'Plateau Science Zone', capital: 'Vostok Camp', majorCity: 'Aurora Dome' }
        ]
      }
    ]
  },
  {
    continentName: 'Asia',
    areaSqKm: 44579000,
    bounds: [[5, 25], [77, 180]],
    populationScale: 1.34,
    areaScale: 1.08,
    countries: [
      {
        countryName: 'India',
        capital: 'New Delhi',
        populationScale: 1.48,
        states: [
          { stateName: 'Maharashtra', capital: 'Mumbai', majorCity: 'Nagpur' },
          { stateName: 'Tamil Nadu', capital: 'Chennai', majorCity: 'Coimbatore' }
        ]
      },
      {
        countryName: 'China',
        capital: 'Beijing',
        populationScale: 1.68,
        states: [
          { stateName: 'Guangdong', capital: 'Guangzhou', majorCity: 'Shenzhen' },
          { stateName: 'Jiangsu', capital: 'Nanjing', majorCity: 'Suzhou' }
        ]
      },
      {
        countryName: 'Japan',
        capital: 'Tokyo',
        populationScale: 0.98,
        states: [
          { stateName: 'Tokyo Metropolis', capital: 'Tokyo', majorCity: 'Hachioji' },
          { stateName: 'Osaka Prefecture', capital: 'Osaka', majorCity: 'Sakai' }
        ]
      },
      {
        countryName: 'Saudi Arabia',
        capital: 'Riyadh',
        populationScale: 0.76,
        states: [
          { stateName: 'Riyadh Province', capital: 'Riyadh', majorCity: 'Al Kharj' },
          { stateName: 'Makkah Region', capital: 'Jeddah', majorCity: 'Taif' }
        ]
      },
      {
        countryName: 'Indonesia',
        capital: 'Jakarta',
        populationScale: 1.1,
        states: [
          { stateName: 'Jakarta Special Region', capital: 'Jakarta', majorCity: 'Depok' },
          { stateName: 'East Java', capital: 'Surabaya', majorCity: 'Malang' }
        ]
      }
    ]
  },
  {
    continentName: 'Europe',
    areaSqKm: 10180000,
    bounds: [[35, -25], [72, 45]],
    populationScale: 0.88,
    areaScale: 0.88,
    countries: [
      {
        countryName: 'Germany',
        capital: 'Berlin',
        populationScale: 0.98,
        states: [
          { stateName: 'Bavaria', capital: 'Munich', majorCity: 'Augsburg' },
          { stateName: 'Hesse', capital: 'Wiesbaden', majorCity: 'Frankfurt' }
        ]
      },
      {
        countryName: 'France',
        capital: 'Paris',
        populationScale: 0.94,
        states: [
          { stateName: 'Ile de France', capital: 'Paris', majorCity: 'Saint Denis' },
          { stateName: 'Auvergne Rhone Alpes', capital: 'Lyon', majorCity: 'Grenoble' }
        ]
      },
      {
        countryName: 'Italy',
        capital: 'Rome',
        populationScale: 0.9,
        states: [
          { stateName: 'Lazio', capital: 'Rome', majorCity: 'Latina' },
          { stateName: 'Lombardy', capital: 'Milan', majorCity: 'Brescia' }
        ]
      },
      {
        countryName: 'Spain',
        capital: 'Madrid',
        populationScale: 0.86,
        states: [
          { stateName: 'Community of Madrid', capital: 'Madrid', majorCity: 'Alcala' },
          { stateName: 'Catalonia', capital: 'Barcelona', majorCity: 'Tarragona' }
        ]
      },
      {
        countryName: 'Sweden',
        capital: 'Stockholm',
        populationScale: 0.6,
        states: [
          { stateName: 'Stockholm County', capital: 'Stockholm', majorCity: 'Sodertalje' },
          { stateName: 'West Gotaland', capital: 'Gothenburg', majorCity: 'Boras' }
        ]
      }
    ]
  },
  {
    continentName: 'North America',
    areaSqKm: 24709000,
    bounds: [[7, -170], [83, -52]],
    populationScale: 1.02,
    areaScale: 1.12,
    countries: [
      {
        countryName: 'United States',
        capital: 'Washington',
        populationScale: 1.22,
        states: [
          { stateName: 'California', capital: 'Sacramento', majorCity: 'San Diego' },
          { stateName: 'Texas', capital: 'Austin', majorCity: 'Houston' }
        ]
      },
      {
        countryName: 'Canada',
        capital: 'Ottawa',
        populationScale: 0.76,
        states: [
          { stateName: 'Ontario', capital: 'Toronto', majorCity: 'Mississauga' },
          { stateName: 'British Columbia', capital: 'Victoria', majorCity: 'Vancouver' }
        ]
      },
      {
        countryName: 'Mexico',
        capital: 'Mexico City',
        populationScale: 0.98,
        states: [
          { stateName: 'Jalisco', capital: 'Guadalajara', majorCity: 'Puerto Vallarta' },
          { stateName: 'Nuevo Leon', capital: 'Monterrey', majorCity: 'San Nicolas' }
        ]
      },
      {
        countryName: 'Cuba',
        capital: 'Havana',
        populationScale: 0.62,
        states: [
          { stateName: 'Havana Province', capital: 'Havana', majorCity: 'Matanzas' },
          { stateName: 'Santiago de Cuba', capital: 'Santiago de Cuba', majorCity: 'Guantanamo' }
        ]
      },
      {
        countryName: 'Panama',
        capital: 'Panama City',
        populationScale: 0.48,
        states: [
          { stateName: 'Panama Province', capital: 'Panama City', majorCity: 'Colon' },
          { stateName: 'Chiriqui', capital: 'David', majorCity: 'Boquete' }
        ]
      }
    ]
  },
  {
    continentName: 'Oceania',
    areaSqKm: 8526000,
    bounds: [[-50, 110], [5, 180]],
    populationScale: 0.5,
    areaScale: 0.86,
    countries: [
      {
        countryName: 'Australia',
        capital: 'Canberra',
        populationScale: 0.94,
        states: [
          { stateName: 'New South Wales', capital: 'Sydney', majorCity: 'Newcastle' },
          { stateName: 'Victoria', capital: 'Melbourne', majorCity: 'Geelong' }
        ]
      },
      {
        countryName: 'New Zealand',
        capital: 'Wellington',
        populationScale: 0.42,
        states: [
          { stateName: 'Auckland Region', capital: 'Auckland', majorCity: 'Manukau' },
          { stateName: 'Wellington Region', capital: 'Wellington', majorCity: 'Lower Hutt' }
        ]
      },
      {
        countryName: 'Papua New Guinea',
        capital: 'Port Moresby',
        populationScale: 0.34,
        states: [
          { stateName: 'National Capital District', capital: 'Port Moresby', majorCity: 'Bereina' },
          { stateName: 'Morobe Province', capital: 'Lae', majorCity: 'Bulolo' }
        ]
      },
      {
        countryName: 'Fiji',
        capital: 'Suva',
        populationScale: 0.24,
        states: [
          { stateName: 'Central Division', capital: 'Suva', majorCity: 'Nausori' },
          { stateName: 'Western Division', capital: 'Lautoka', majorCity: 'Nadi' }
        ]
      },
      {
        countryName: 'Samoa',
        capital: 'Apia',
        populationScale: 0.14,
        states: [
          { stateName: 'Tuamasaga', capital: 'Apia', majorCity: 'Faleasiu' },
          { stateName: 'Gagaemauga', capital: 'Salelologa', majorCity: 'Safotu' }
        ]
      }
    ]
  },
  {
    continentName: 'South America',
    areaSqKm: 17840000,
    bounds: [[-56, -82], [13, -34]],
    populationScale: 0.96,
    areaScale: 0.94,
    countries: [
      {
        countryName: 'Brazil',
        capital: 'Brasilia',
        populationScale: 1.26,
        states: [
          { stateName: 'Sao Paulo', capital: 'Sao Paulo', majorCity: 'Campinas' },
          { stateName: 'Bahia', capital: 'Salvador', majorCity: 'Feira de Santana' }
        ]
      },
      {
        countryName: 'Argentina',
        capital: 'Buenos Aires',
        populationScale: 0.8,
        states: [
          { stateName: 'Buenos Aires Province', capital: 'La Plata', majorCity: 'Mar del Plata' },
          { stateName: 'Cordoba Province', capital: 'Cordoba', majorCity: 'Rio Cuarto' }
        ]
      },
      {
        countryName: 'Chile',
        capital: 'Santiago',
        populationScale: 0.64,
        states: [
          { stateName: 'Santiago Metropolitan Region', capital: 'Santiago', majorCity: 'Puente Alto' },
          { stateName: 'Valparaiso Region', capital: 'Valparaiso', majorCity: 'Vina del Mar' }
        ]
      },
      {
        countryName: 'Peru',
        capital: 'Lima',
        populationScale: 0.72,
        states: [
          { stateName: 'Lima Region', capital: 'Lima', majorCity: 'Callao' },
          { stateName: 'Arequipa Region', capital: 'Arequipa', majorCity: 'Camana' }
        ]
      },
      {
        countryName: 'Colombia',
        capital: 'Bogota',
        populationScale: 0.82,
        states: [
          { stateName: 'Cundinamarca', capital: 'Bogota', majorCity: 'Soacha' },
          { stateName: 'Antioquia', capital: 'Medellin', majorCity: 'Bello' }
        ]
      }
    ]
  }
];

const STATE_SUFFIX_PATTERN =
  /\b(state|province|region|county|division|governorate|prefecture|metropolis|territory|zone|district|special|community|capital|national)\b/gi;

function splitBounds(bounds, count, orientation = 'vertical') {
  const [[south, west], [north, east]] = bounds;
  const latSpan = north - south;
  const lngSpan = east - west;
  const segments = [];
  const isVertical = orientation === 'vertical';

  for (let index = 0; index < count; index += 1) {
    const startRatio = index / count;
    const endRatio = (index + 1) / count;

    if (isVertical) {
      segments.push([
        [south, west + lngSpan * startRatio],
        [north, west + lngSpan * endRatio]
      ]);
    } else {
      segments.push([
        [south + latSpan * startRatio, west],
        [south + latSpan * endRatio, east]
      ]);
    }
  }

  return segments;
}

function computeCenter(bounds) {
  const [[south, west], [north, east]] = bounds;
  return [(south + north) / 2, (west + east) / 2];
}

function addPadding(bounds, factor = 0.08) {
  const [[south, west], [north, east]] = bounds;
  const latPad = (north - south) * factor;
  const lngPad = (east - west) * factor;
  return [
    [south + latPad, west + lngPad],
    [north - latPad, east - lngPad]
  ];
}

function allocateIntegers(total, ratios) {
  const raw = ratios.map((ratio) => total * ratio);
  const base = raw.map((value) => Math.floor(value));
  let remainder = total - base.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((left, right) => right.fraction - left.fraction);

  for (let index = 0; index < remainder; index += 1) {
    base[order[index % order.length].index] += 1;
  }

  return base;
}

function toFixedNumber(value) {
  return Number.parseFloat(value.toFixed(2));
}

function normalizeStateLabel(stateName) {
  return stateName
    .replace(STATE_SUFFIX_PATTERN, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function buildDistrictTemplates(stateSpec, basePopulation, baseArea) {
  const stateLabel = normalizeStateLabel(stateSpec.stateName) || stateSpec.stateName;

  return [
    {
      districtName: `${stateLabel} Capital District`,
      headquarters: stateSpec.capital,
      basePopulation,
      baseArea,
      cityNames: [stateSpec.capital, `Metro ${stateLabel}`]
    },
    {
      districtName: `${stateLabel} Regional District`,
      headquarters: stateSpec.majorCity,
      basePopulation: Math.max(6000, Math.round(basePopulation * 0.82)),
      baseArea: Math.max(16, Math.round(baseArea * 0.74)),
      cityNames: [stateSpec.majorCity, `${stateLabel} Junction`]
    }
  ];
}

function buildSeedData() {
  const data = {
    continents: [],
    countries: [],
    states: [],
    districts: [],
    cities: [],
    municipalities: [],
    wards: [],
    metadata: {
      continents: {},
      countries: {},
      states: {},
      districts: {},
      cities: {},
      municipalities: {},
      wards: {}
    }
  };

  const ids = {
    continent: 1,
    country: 1,
    state: 1,
    district: 1,
    city: 1,
    municipality: 1,
    ward: 1
  };

  CONTINENT_SPECS.forEach((continentSpec, continentIndex) => {
    const continentId = ids.continent++;
    data.continents.push({
      continent_id: continentId,
      continent_name: continentSpec.continentName,
      area_sq_km: continentSpec.areaSqKm,
      no_of_countries: continentSpec.countries.length
    });
    data.metadata.continents[continentId] = {
      bounds: continentSpec.bounds,
      center: computeCenter(continentSpec.bounds)
    };

    const countryBounds = splitBounds(
      addPadding(continentSpec.bounds, 0.06),
      continentSpec.countries.length,
      continentIndex % 2 === 0 ? 'vertical' : 'horizontal'
    );

    continentSpec.countries.forEach((countrySpec, countryIndex) => {
      const countryId = ids.country++;
      const currentCountryBounds = addPadding(countryBounds[countryIndex], 0.08);

      data.countries.push({
        country_id: countryId,
        country_name: countrySpec.countryName,
        capital: countrySpec.capital,
        continent_id: continentId
      });
      data.metadata.countries[countryId] = {
        bounds: currentCountryBounds,
        center: computeCenter(currentCountryBounds)
      };

      const stateBounds = splitBounds(
        currentCountryBounds,
        countrySpec.states.length,
        countryIndex % 2 === 0 ? 'horizontal' : 'vertical'
      );

      countrySpec.states.forEach((stateSpec, stateIndex) => {
        const stateId = ids.state++;
        const currentStateBounds = addPadding(stateBounds[stateIndex], 0.08);

        data.states.push({
          state_id: stateId,
          state_name: stateSpec.stateName,
          capital: stateSpec.capital,
          country_id: countryId
        });
        data.metadata.states[stateId] = {
          bounds: currentStateBounds,
          center: computeCenter(currentStateBounds)
        };

        const populationScale = continentSpec.populationScale * (countrySpec.populationScale || 1);
        const areaScale = continentSpec.areaScale * (countrySpec.areaScale || 1);
        const basePopulation = Math.max(
          7000,
          Math.round((320000 + continentIndex * 40000 + countryIndex * 78000 + stateIndex * 56000) * populationScale)
        );
        const baseArea = Math.max(
          18,
          Math.round((85 + countryIndex * 14 + stateIndex * 12) * areaScale)
        );
        const districtTemplates = buildDistrictTemplates(stateSpec, basePopulation, baseArea);
        const districtBounds = splitBounds(
          currentStateBounds,
          districtTemplates.length,
          stateIndex % 2 === 0 ? 'vertical' : 'horizontal'
        );

        districtTemplates.forEach((districtTemplate, districtIndex) => {
          const districtId = ids.district++;
          const currentDistrictBounds = addPadding(districtBounds[districtIndex], 0.08);

          data.districts.push({
            district_id: districtId,
            district_name: districtTemplate.districtName,
            headquarters: districtTemplate.headquarters,
            state_id: stateId
          });
          data.metadata.districts[districtId] = {
            bounds: currentDistrictBounds,
            center: computeCenter(currentDistrictBounds)
          };

          const cityBounds = splitBounds(
            currentDistrictBounds,
            districtTemplate.cityNames.length,
            districtIndex % 2 === 0 ? 'vertical' : 'horizontal'
          );
          const secondaryPopulationFactor = 0.42 + ((continentIndex + countryIndex + districtIndex) % 3) * 0.06;
          const secondaryAreaFactor = 0.44 + ((stateIndex + districtIndex) % 2) * 0.08;
          const cityPopulations = [
            districtTemplate.basePopulation,
            Math.max(4200, Math.round(districtTemplate.basePopulation * secondaryPopulationFactor))
          ];
          const cityAreas = [
            districtTemplate.baseArea,
            Math.max(10, Math.round(districtTemplate.baseArea * secondaryAreaFactor))
          ];

          districtTemplate.cityNames.forEach((cityName, cityIndex) => {
            const cityId = ids.city++;
            const currentCityBounds = addPadding(cityBounds[cityIndex], 0.2);
            const center = computeCenter(currentCityBounds);

            data.cities.push({
              city_id: cityId,
              city_name: cityName,
              area_sq_km: cityAreas[cityIndex],
              population: cityPopulations[cityIndex],
              district_id: districtId
            });
            data.metadata.cities[cityId] = {
              bounds: currentCityBounds,
              center,
              latitude: toFixedNumber(center[0]),
              longitude: toFixedNumber(center[1])
            };

            const municipalityBounds = splitBounds(
              currentCityBounds,
              2,
              cityIndex % 2 === 0 ? 'horizontal' : 'vertical'
            );
            const municipalityPopulationSplit = allocateIntegers(cityPopulations[cityIndex], [0.58, 0.42]);
            const municipalityAreaSplit = [
              toFixedNumber(cityAreas[cityIndex] * 0.55),
              toFixedNumber(cityAreas[cityIndex] * 0.45)
            ];

            municipalityBounds.forEach((municipalityBoundsEntry, municipalityIndex) => {
              const municipalityId = ids.municipality++;
              const currentMunicipalityBounds = addPadding(municipalityBoundsEntry, 0.16);
              const municipalityCenter = computeCenter(currentMunicipalityBounds);

              data.municipalities.push({
                municipality_id: municipalityId,
                municipality_name:
                  municipalityIndex === 0
                    ? `${cityName} Central Municipality`
                    : `${cityName} Civic Municipality`,
                mayor_name: MAYOR_NAMES[(municipalityId - 1) % MAYOR_NAMES.length],
                transport_budget: Math.round(
                  municipalityPopulationSplit[municipalityIndex] * (municipalityIndex === 0 ? 1.72 : 1.48) +
                    cityAreas[cityIndex] * 64000
                ),
                employee_budget: Math.round(
                  municipalityPopulationSplit[municipalityIndex] * (municipalityIndex === 0 ? 1.94 : 1.8) +
                    cityAreas[cityIndex] * 76000
                ),
                city_id: cityId
              });
              data.metadata.municipalities[municipalityId] = {
                bounds: currentMunicipalityBounds,
                center: municipalityCenter,
                latitude: toFixedNumber(municipalityCenter[0]),
                longitude: toFixedNumber(municipalityCenter[1])
              };

              const wardBounds = splitBounds(
                currentMunicipalityBounds,
                3,
                municipalityIndex % 2 === 0 ? 'vertical' : 'horizontal'
              );
              const wardPopulationSplit = allocateIntegers(
                municipalityPopulationSplit[municipalityIndex],
                [0.37, 0.34, 0.29]
              );
              const wardAreaRatios = [0.4, 0.34, 0.26];

              wardBounds.forEach((wardBoundsEntry, wardIndex) => {
                const wardId = ids.ward++;
                const currentWardBounds = addPadding(wardBoundsEntry, 0.1);
                const wardCenter = computeCenter(currentWardBounds);

                data.wards.push({
                  ward_id: wardId,
                  ward_number: wardIndex + 1,
                  population: wardPopulationSplit[wardIndex],
                  ward_area: toFixedNumber(municipalityAreaSplit[municipalityIndex] * wardAreaRatios[wardIndex]),
                  municipality_id: municipalityId
                });
                data.metadata.wards[wardId] = {
                  bounds: currentWardBounds,
                  center: wardCenter,
                  latitude: toFixedNumber(wardCenter[0]),
                  longitude: toFixedNumber(wardCenter[1])
                };
              });
            });
          });
        });
      });
    });
  });

  return data;
}

module.exports = {
  buildSeedData
};
