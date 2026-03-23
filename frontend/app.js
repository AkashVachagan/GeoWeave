import { ChartManager } from './charts/chartManager.js';
import { renderEntityCards } from './components/cards.js';
import { renderDataTable } from './components/table.js';
import { renderTreeView } from './components/treeView.js';
import { MapManager } from './map/mapManager.js';
import { ROUTE_DEFINITIONS, ROUTES_BY_KEY, createRouter } from './router.js';

const appRoot = document.querySelector('#app');
const treeRoot = document.querySelector('#treeView');
const globalSearchInput = document.querySelector('#globalSearch');
const searchSuggestionsRoot = document.querySelector('#searchSuggestions');
const sidebarToggle = document.querySelector('#sidebarToggle');
const sidebar = document.querySelector('#sidebar');
const topbarTitle = document.querySelector('#topbarTitle');

const numberFormatter = new Intl.NumberFormat('en-US');
const compactNumberFormatter = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1
});
const decimalFormatter = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2
});
const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
});
const compactCurrencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1
});

const state = {
  router: null,
  route: null,
  store: null,
  apiCache: new Map(),
  viewByRoute: new Map(),
  expandedTree: new Set(['continents:1']),
  previewNode: null,
  searchResults: [],
  searchActiveIndex: 0,
  keyboardCardIndex: 0,
  mapManager: null,
  chartManager: null,
  sidebarOpen: false
};

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatNumber(value) {
  return numberFormatter.format(Math.round(value));
}

function formatCompact(value) {
  return compactNumberFormatter.format(value);
}

function formatArea(value) {
  return `${decimalFormatter.format(value)} sq km`;
}

function formatAreaCompact(value) {
  const numericValue = Number(value) || 0;

  if (numericValue >= 1000000) {
    return `${decimalFormatter.format(numericValue / 1000000)}M sq km`;
  }
  if (numericValue >= 1000) {
    return `${decimalFormatter.format(numericValue / 1000)}K sq km`;
  }
  return formatArea(numericValue);
}

function formatCurrency(value, compact = false) {
  return compact ? compactCurrencyFormatter.format(value) : currencyFormatter.format(value);
}

function sumNumericField(items, key) {
  return items.reduce((total, item) => total + Number(item[key] || 0), 0);
}

function countFilledField(items, key) {
  return items.filter((item) => String(item[key] || '').trim()).length;
}

function countDistinctField(items, key) {
  return new Set(
    items
      .map((item) => item[key])
      .filter((value) => value !== undefined && value !== null && value !== '')
  ).size;
}

function renderLoading() {
  appRoot.innerHTML = `
    <section class="surface hero-panel">
      <div class="loading-skeleton">
        <span class="skeleton-line large"></span>
        <span class="skeleton-line medium"></span>
        <span class="skeleton-line small"></span>
      </div>
    </section>
    <section class="metrics-grid">
      ${new Array(4)
        .fill(0)
        .map(
          () => `
            <div class="surface metric-card">
              <div class="loading-skeleton">
                <span class="skeleton-line medium"></span>
                <span class="skeleton-line small"></span>
              </div>
            </div>
          `
        )
        .join('')}
    </section>
    <section class="surface">
      <div class="cards-grid">
        ${new Array(6)
          .fill(0)
          .map(
            () => `
              <div class="entity-card skeleton-card">
                <div class="loading-skeleton">
                  <span class="skeleton-line medium"></span>
                  <span class="skeleton-line small"></span>
                  <span class="skeleton-line small"></span>
                </div>
              </div>
            `
          )
          .join('')}
      </div>
    </section>
  `;
}

function renderError(message) {
  appRoot.innerHTML = `
    <section class="surface empty-state">
      <h3>Unable to load the dashboard</h3>
      <p>${escapeHtml(message)}</p>
    </section>
  `;
}

async function fetchEntities(path, query = {}) {
  const url = new URL(path, window.location.origin);
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });
  const cacheKey = `${url.pathname}${url.search}`;

  if (state.apiCache.has(cacheKey)) {
    return state.apiCache.get(cacheKey);
  }

  const response = await fetch(cacheKey, {
    headers: {
      'X-API-Request': '1',
      Accept: 'application/json'
    }
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error || `Request failed for ${cacheKey}`);
  }

  const payload = await response.json();
  state.apiCache.set(cacheKey, payload.data);
  return payload.data;
}

function groupBy(rows, key) {
  return rows.reduce((map, row) => {
    const bucketKey = row[key];
    if (!map.has(bucketKey)) {
      map.set(bucketKey, []);
    }
    map.get(bucketKey).push(row);
    return map;
  }, new Map());
}

function lookup(rows, key) {
  return new Map(rows.map((row) => [row[key], row]));
}

function sumValues(rows, selector) {
  return rows.reduce((total, row) => total + selector(row), 0);
}

function sumChildren(rows, metrics, idField) {
  return rows.reduce((total, row) => total + (metrics.get(row[idField]) || 0), 0);
}

function sumBudgetChildren(rows, budgetMap, idField) {
  return rows.reduce(
    (totals, row) => {
      const current = budgetMap.get(row[idField]) || { transport: 0, employee: 0 };
      return {
        transport: totals.transport + current.transport,
        employee: totals.employee + current.employee
      };
    },
    { transport: 0, employee: 0 }
  );
}

function buildStore(raw) {
  const relations = {
    countriesByContinent: groupBy(raw.countries, 'continent_id'),
    statesByCountry: groupBy(raw.states, 'country_id'),
    districtsByState: groupBy(raw.districts, 'state_id'),
    citiesByDistrict: groupBy(raw.cities, 'district_id'),
    municipalitiesByCity: groupBy(raw.municipalities, 'city_id'),
    wardsByMunicipality: groupBy(raw.wards, 'municipality_id')
  };

  const byId = {
    continents: lookup(raw.continents, 'continent_id'),
    countries: lookup(raw.countries, 'country_id'),
    states: lookup(raw.states, 'state_id'),
    districts: lookup(raw.districts, 'district_id'),
    cities: lookup(raw.cities, 'city_id'),
    municipalities: lookup(raw.municipalities, 'municipality_id'),
    wards: lookup(raw.wards, 'ward_id')
  };

  const population = {
    wards: new Map(raw.wards.map((ward) => [ward.ward_id, ward.population])),
    municipalities: new Map(),
    cities: new Map(raw.cities.map((city) => [city.city_id, city.population])),
    districts: new Map(),
    states: new Map(),
    countries: new Map(),
    continents: new Map()
  };

  const area = {
    wards: new Map(raw.wards.map((ward) => [ward.ward_id, Number(ward.ward_area)])),
    municipalities: new Map(),
    cities: new Map(raw.cities.map((city) => [city.city_id, Number(city.area_sq_km)])),
    districts: new Map(),
    states: new Map(),
    countries: new Map(),
    continents: new Map(raw.continents.map((continent) => [continent.continent_id, Number(continent.area_sq_km)]))
  };

  const budget = {
    wards: new Map(),
    municipalities: new Map(
      raw.municipalities.map((municipality) => [
        municipality.municipality_id,
        {
          transport: municipality.transport_budget,
          employee: municipality.employee_budget
        }
      ])
    ),
    cities: new Map(),
    districts: new Map(),
    states: new Map(),
    countries: new Map(),
    continents: new Map()
  };

  const counts = {
    countriesByContinent: new Map(),
    statesByCountry: new Map(),
    districtsByState: new Map(),
    citiesByDistrict: new Map(),
    municipalitiesByCity: new Map(),
    wardsByMunicipality: new Map()
  };

  raw.municipalities.forEach((municipality) => {
    const wards = relations.wardsByMunicipality.get(municipality.municipality_id) || [];
    counts.wardsByMunicipality.set(municipality.municipality_id, wards.length);
    population.municipalities.set(
      municipality.municipality_id,
      sumValues(wards, (ward) => ward.population)
    );
    area.municipalities.set(
      municipality.municipality_id,
      sumValues(wards, (ward) => Number(ward.ward_area))
    );
  });

  raw.cities.forEach((city) => {
    const municipalities = relations.municipalitiesByCity.get(city.city_id) || [];
    counts.municipalitiesByCity.set(city.city_id, municipalities.length);
    budget.cities.set(
      city.city_id,
      sumBudgetChildren(municipalities, budget.municipalities, 'municipality_id')
    );
  });

  raw.districts.forEach((district) => {
    const cities = relations.citiesByDistrict.get(district.district_id) || [];
    counts.citiesByDistrict.set(district.district_id, cities.length);
    population.districts.set(
      district.district_id,
      sumChildren(cities, population.cities, 'city_id')
    );
    area.districts.set(district.district_id, sumChildren(cities, area.cities, 'city_id'));
    budget.districts.set(
      district.district_id,
      sumBudgetChildren(cities, budget.cities, 'city_id')
    );
  });

  raw.states.forEach((stateRow) => {
    const districts = relations.districtsByState.get(stateRow.state_id) || [];
    counts.districtsByState.set(stateRow.state_id, districts.length);
    population.states.set(
      stateRow.state_id,
      sumChildren(districts, population.districts, 'district_id')
    );
    area.states.set(stateRow.state_id, sumChildren(districts, area.districts, 'district_id'));
    budget.states.set(
      stateRow.state_id,
      sumBudgetChildren(districts, budget.districts, 'district_id')
    );
  });

  raw.countries.forEach((country) => {
    const states = relations.statesByCountry.get(country.country_id) || [];
    counts.statesByCountry.set(country.country_id, states.length);
    population.countries.set(
      country.country_id,
      sumChildren(states, population.states, 'state_id')
    );
    area.countries.set(country.country_id, sumChildren(states, area.states, 'state_id'));
    budget.countries.set(
      country.country_id,
      sumBudgetChildren(states, budget.states, 'state_id')
    );
  });

  raw.continents.forEach((continent) => {
    const countries = relations.countriesByContinent.get(continent.continent_id) || [];
    counts.countriesByContinent.set(continent.continent_id, countries.length);
    population.continents.set(
      continent.continent_id,
      sumChildren(countries, population.countries, 'country_id')
    );
    budget.continents.set(
      continent.continent_id,
      sumBudgetChildren(countries, budget.countries, 'country_id')
    );
  });

  return {
    ...raw,
    relations,
    byId,
    derived: {
      population,
      area,
      budget,
      counts
    }
  };
}

function getRouteKeyForCache(route) {
  const queryString = new URLSearchParams(route.query).toString();
  return `${route.path}?${queryString}`;
}

function getRouteItems(route) {
  const routeKey = route.key;
  const queryKey = route.config.queryKey;
  const queryValue = queryKey ? Number(route.query[queryKey]) : null;

  if (!queryKey || Number.isNaN(queryValue)) {
    return state.store[routeKey];
  }

  switch (routeKey) {
    case 'countries':
      return state.store.relations.countriesByContinent.get(queryValue) || [];
    case 'states':
      return state.store.relations.statesByCountry.get(queryValue) || [];
    case 'districts':
      return state.store.relations.districtsByState.get(queryValue) || [];
    case 'cities':
      return state.store.relations.citiesByDistrict.get(queryValue) || [];
    case 'municipalities':
      return state.store.relations.municipalitiesByCity.get(queryValue) || [];
    case 'wards':
      return state.store.relations.wardsByMunicipality.get(queryValue) || [];
    default:
      return state.store[routeKey];
  }
}

function getSelectedContext(route) {
  const queryKey = route.config.queryKey;
  if (!queryKey) {
    return null;
  }

  const queryValue = Number(route.query[queryKey]);
  if (Number.isNaN(queryValue)) {
    return null;
  }

  switch (route.key) {
    case 'countries':
      return {
        level: 'continents',
        entity: state.store.byId.continents.get(queryValue)
      };
    case 'states':
      return {
        level: 'countries',
        entity: state.store.byId.countries.get(queryValue)
      };
    case 'districts':
      return {
        level: 'states',
        entity: state.store.byId.states.get(queryValue)
      };
    case 'cities':
      return {
        level: 'districts',
        entity: state.store.byId.districts.get(queryValue)
      };
    case 'municipalities':
      return {
        level: 'cities',
        entity: state.store.byId.cities.get(queryValue)
      };
    case 'wards':
      return {
        level: 'municipalities',
        entity: state.store.byId.municipalities.get(queryValue)
      };
    default:
      return null;
  }
}

function getEntityLabel(levelKey, entity) {
  switch (levelKey) {
    case 'continents':
      return entity.continent_name;
    case 'countries':
      return entity.country_name;
    case 'states':
      return entity.state_name;
    case 'districts':
      return entity.district_name;
    case 'cities':
      return entity.city_name;
    case 'municipalities':
      return entity.municipality_name;
    case 'wards':
      return `Ward ${entity.ward_number}`;
    default:
      return 'Unknown';
  }
}

function buildEntityChain(levelKey, entity) {
  if (!entity) {
    return [];
  }

  switch (levelKey) {
    case 'continents':
      return [{ level: 'continents', entity }];
    case 'countries': {
      const continent = state.store.byId.continents.get(entity.continent_id);
      return [
        { level: 'continents', entity: continent },
        { level: 'countries', entity }
      ];
    }
    case 'states': {
      const country = state.store.byId.countries.get(entity.country_id);
      const continent = state.store.byId.continents.get(country.continent_id);
      return [
        { level: 'continents', entity: continent },
        { level: 'countries', entity: country },
        { level: 'states', entity }
      ];
    }
    case 'districts': {
      const stateRow = state.store.byId.states.get(entity.state_id);
      const country = state.store.byId.countries.get(stateRow.country_id);
      const continent = state.store.byId.continents.get(country.continent_id);
      return [
        { level: 'continents', entity: continent },
        { level: 'countries', entity: country },
        { level: 'states', entity: stateRow },
        { level: 'districts', entity }
      ];
    }
    case 'cities': {
      const district = state.store.byId.districts.get(entity.district_id);
      const stateRow = state.store.byId.states.get(district.state_id);
      const country = state.store.byId.countries.get(stateRow.country_id);
      const continent = state.store.byId.continents.get(country.continent_id);
      return [
        { level: 'continents', entity: continent },
        { level: 'countries', entity: country },
        { level: 'states', entity: stateRow },
        { level: 'districts', entity: district },
        { level: 'cities', entity }
      ];
    }
    case 'municipalities': {
      const city = state.store.byId.cities.get(entity.city_id);
      return [...buildEntityChain('cities', city), { level: 'municipalities', entity }];
    }
    default:
      return [];
  }
}

function getNodeNavigationTarget(levelKey, entity) {
  switch (levelKey) {
    case 'continents':
      return { path: '/countries', query: { continent_id: entity.continent_id } };
    case 'countries':
      return { path: '/states', query: { country_id: entity.country_id } };
    case 'states':
      return { path: '/districts', query: { state_id: entity.state_id } };
    case 'districts':
      return { path: '/cities', query: { district_id: entity.district_id } };
    case 'cities':
      return { path: '/municipalities', query: { city_id: entity.city_id } };
    case 'municipalities':
      return { path: '/wards', query: { municipality_id: entity.municipality_id } };
    case 'wards':
      return { path: '/wards', query: { municipality_id: entity.municipality_id } };
    default:
      return { path: '/continents', query: {} };
  }
}

function buildBreadcrumbs(route, selectedContext) {
  const breadcrumbs = [];
  const chain = selectedContext ? buildEntityChain(selectedContext.level, selectedContext.entity) : [];

  chain.forEach((entry) => {
    if (!entry.entity) {
      return;
    }

    breadcrumbs.push({
      label: getEntityLabel(entry.level, entry.entity),
      ...getNodeNavigationTarget(entry.level, entry.entity)
    });
  });

  breadcrumbs.push({
    label: route.config.plural,
    path: route.path,
    query: route.query
  });

  return breadcrumbs;
}

function getBackTarget(route, selectedContext) {
  if (!route.config.backTarget) {
    return null;
  }

  if (!selectedContext) {
    return {
      ...route.config.backTarget,
      query: {}
    };
  }

  const queryField = route.config.backTarget.queryFromContextField;
  if (!queryField) {
    return {
      ...route.config.backTarget,
      query: {}
    };
  }

  const parentRouteKey = route.config.backTarget.path.replace('/', '');
  const parentQueryKey = ROUTES_BY_KEY[parentRouteKey]?.queryKey;

  return {
    ...route.config.backTarget,
    query: {
      [parentQueryKey]: selectedContext.entity[queryField]
    }
  };
}

function getMetricMap(metricType, routeKey) {
  return state.store.derived[metricType][routeKey];
}

function getTitle(routeKey, item) {
  switch (routeKey) {
    case 'continents':
      return item.continent_name;
    case 'countries':
      return item.country_name;
    case 'states':
      return item.state_name;
    case 'districts':
      return item.district_name;
    case 'cities':
      return item.city_name;
    case 'municipalities':
      return item.municipality_name;
    case 'wards':
      return `Ward ${item.ward_number}`;
    default:
      return 'Unknown';
  }
}

function getSubtitle(routeKey, item) {
  switch (routeKey) {
    case 'continents':
      return `${item.no_of_countries} countries in the normalized layer`;
    case 'countries':
      return `Capital city: ${item.capital}`;
    case 'states':
      return `Capital city: ${item.capital}`;
    case 'districts':
      return `Headquarters: ${item.headquarters}`;
    case 'cities': {
      const district = state.store.byId.districts.get(item.district_id);
      return `District: ${district?.district_name || 'Unknown'}`;
    }
    case 'municipalities':
      return `Mayor: ${item.mayor_name}`;
    case 'wards': {
      const municipality = state.store.byId.municipalities.get(item.municipality_id);
      return `Municipality: ${municipality?.municipality_name || 'Unknown'}`;
    }
    default:
      return '';
  }
}

function getPill(routeKey) {
  if (routeKey === 'continents' || routeKey === 'cities' || routeKey === 'wards') {
    return 'Stored fields';
  }
  if (routeKey === 'municipalities') {
    return 'Budget table';
  }
  return 'Linked fields';
}

function getRouteLinkLabel(routeKey, item) {
  switch (routeKey) {
    case 'countries':
      return state.store.byId.continents.get(item.continent_id)?.continent_name || `Continent ${item.continent_id}`;
    case 'states':
      return state.store.byId.countries.get(item.country_id)?.country_name || `Country ${item.country_id}`;
    case 'districts':
      return state.store.byId.states.get(item.state_id)?.state_name || `State ${item.state_id}`;
    case 'cities':
      return state.store.byId.districts.get(item.district_id)?.district_name || `District ${item.district_id}`;
    case 'municipalities':
      return state.store.byId.cities.get(item.city_id)?.city_name || `City ${item.city_id}`;
    case 'wards':
      return (
        state.store.byId.municipalities.get(item.municipality_id)?.municipality_name ||
        `Municipality ${item.municipality_id}`
      );
    default:
      return '';
  }
}

function getCardStats(routeKey, item, metrics) {
  switch (routeKey) {
    case 'continents':
      return [
        { label: 'Area', value: formatAreaCompact(item.area_sq_km) },
        { label: 'Countries', value: String(item.no_of_countries) },
        { label: 'ID', value: `#${item.continent_id}` }
      ];
    case 'countries':
      return [
        { label: 'Capital', value: item.capital },
        { label: 'Continent', value: getRouteLinkLabel(routeKey, item) },
        { label: 'ID', value: `#${item.country_id}` }
      ];
    case 'states':
      return [
        { label: 'Capital', value: item.capital },
        { label: 'Country', value: getRouteLinkLabel(routeKey, item) },
        { label: 'ID', value: `#${item.state_id}` }
      ];
    case 'districts':
      return [
        { label: 'HQ', value: item.headquarters },
        { label: 'State', value: getRouteLinkLabel(routeKey, item) },
        { label: 'ID', value: `#${item.district_id}` }
      ];
    case 'cities':
      return [
        { label: 'Area', value: formatAreaCompact(item.area_sq_km) },
        { label: 'Population', value: formatCompact(item.population) },
        { label: 'District', value: getRouteLinkLabel(routeKey, item) }
      ];
    case 'municipalities':
      return [
        { label: 'Mayor', value: item.mayor_name },
        { label: 'Transport', value: formatCurrency(item.transport_budget, true) },
        { label: 'Employee', value: formatCurrency(item.employee_budget, true) }
      ];
    case 'wards':
      return [
        { label: 'Population', value: formatCompact(item.population) },
        { label: 'Area', value: formatAreaCompact(item.ward_area) },
        { label: 'Municipality', value: getRouteLinkLabel(routeKey, item) }
      ];
    default:
      return [];
  }
}

function decorateItems(routeKey, items) {
  const populationMap = getMetricMap('population', routeKey);
  const areaMap = getMetricMap('area', routeKey);
  const budgetMap = getMetricMap('budget', routeKey);
  const config = ROUTES_BY_KEY[routeKey];

  return items.map((item) => {
    const id = item[config.idField];
    const metrics = {
      population: populationMap.get(id) || 0,
      area: areaMap.get(id) || 0,
      budget: budgetMap.get(id) || { transport: 0, employee: 0 }
    };

    return {
      ...item,
      _id: id,
      _title: getTitle(routeKey, item),
      _subtitle: getSubtitle(routeKey, item),
      _pill: getPill(routeKey),
      _eyebrow: config.singular,
      _population: metrics.population,
      _area: metrics.area,
      _budgetTransport: metrics.budget.transport,
      _budgetEmployee: metrics.budget.employee,
      _cardStats: getCardStats(routeKey, item, metrics)
    };
  });
}

function getRouteView(route, items) {
  const routeCacheKey = getRouteKeyForCache(route);
  const existing = state.viewByRoute.get(routeCacheKey);
  const maxPopulation = Math.max(1, ...items.map((item) => item._population));
  const maxArea = Math.max(1, ...items.map((item) => item._area));
  const savedPopulationFloor = Number(existing?.populationFloor);
  const savedAreaCeiling = Number(existing?.areaCeiling);

  const baseView = existing || {
    searchTerm: '',
    searchDraft: '',
    populationFloor: 0,
    areaCeiling: maxArea,
    initialGroup: 'all',
    sortKey: 'title',
    sortDirection: 'asc',
    page: 1
  };

  const nextView = {
    ...baseView,
    searchDraft: typeof baseView.searchDraft === 'string' ? baseView.searchDraft : baseView.searchTerm || '',
    populationFloor: Math.min(Math.max(0, Number.isFinite(savedPopulationFloor) ? savedPopulationFloor : 0), maxPopulation),
    areaCeiling: Math.min(Math.max(0, Number.isFinite(savedAreaCeiling) ? savedAreaCeiling : maxArea), maxArea),
    initialGroup: baseView.initialGroup || 'all'
  };

  state.viewByRoute.set(routeCacheKey, nextView);
  return nextView;
}

function matchesAlpha(title, initialGroup) {
  if (initialGroup === 'all') {
    return true;
  }

  const letter = title.trim().charAt(0).toUpperCase();
  if (initialGroup === 'a-f') {
    return letter >= 'A' && letter <= 'F';
  }
  if (initialGroup === 'g-l') {
    return letter >= 'G' && letter <= 'L';
  }
  if (initialGroup === 'm-r') {
    return letter >= 'M' && letter <= 'R';
  }
  return letter >= 'S' && letter <= 'Z';
}

function getLocalSearchValues(routeKey, item) {
  switch (routeKey) {
    case 'countries':
    case 'states':
      return [item._title, item.capital];
    case 'districts':
      return [item._title, item.headquarters];
    case 'municipalities':
      return [item._title, item.mayor_name];
    case 'wards':
      return [item._title];
    default:
      return [item._title];
  }
}

function applyFilters(routeKey, items, view) {
  const normalizedSearch = view.searchTerm.trim().toLowerCase();

  return items.filter((item) => {
    const matchesSearch =
      !normalizedSearch ||
      getLocalSearchValues(routeKey, item).some((value) =>
        String(value || '')
          .trim()
          .toLowerCase()
          .startsWith(normalizedSearch)
      );
    const matchesPopulation = item._population >= view.populationFloor;
    const matchesArea = item._area <= view.areaCeiling;
    const matchesLetter = matchesAlpha(item._title, view.initialGroup);

    return matchesSearch && matchesPopulation && matchesArea && matchesLetter;
  });
}

function buildSummaryCards(routeKey, items) {
  switch (routeKey) {
    case 'continents':
      return [
        {
          label: 'Visible Continents',
          value: items.length,
          format: 'integer',
          note: 'Matching continent rows'
        },
        {
          label: 'Stored Area',
          value: sumNumericField(items, 'area_sq_km'),
          format: 'areaCompact',
          note: 'Sum of Continent.area_sq_km'
        },
        {
          label: 'Declared Countries',
          value: sumNumericField(items, 'no_of_countries'),
          format: 'integer',
          note: 'Sum of Continent.no_of_countries'
        }
      ];
    case 'countries':
      return [
        {
          label: 'Visible Countries',
          value: items.length,
          format: 'integer',
          note: 'Matching country rows'
        },
        {
          label: 'Capitals Listed',
          value: countFilledField(items, 'capital'),
          format: 'integer',
          note: 'Rows with a capital value'
        },
        {
          label: 'Continent Links',
          value: countDistinctField(items, 'continent_id'),
          format: 'integer',
          note: 'Distinct continent_id values'
        }
      ];
    case 'states':
      return [
        {
          label: 'Visible States',
          value: items.length,
          format: 'integer',
          note: 'Matching state rows'
        },
        {
          label: 'Capitals Listed',
          value: countFilledField(items, 'capital'),
          format: 'integer',
          note: 'Rows with a capital value'
        },
        {
          label: 'Country Links',
          value: countDistinctField(items, 'country_id'),
          format: 'integer',
          note: 'Distinct country_id values'
        }
      ];
    case 'districts':
      return [
        {
          label: 'Visible Districts',
          value: items.length,
          format: 'integer',
          note: 'Matching district rows'
        },
        {
          label: 'HQ Listed',
          value: countFilledField(items, 'headquarters'),
          format: 'integer',
          note: 'Rows with a headquarters value'
        },
        {
          label: 'State Links',
          value: countDistinctField(items, 'state_id'),
          format: 'integer',
          note: 'Distinct state_id values'
        }
      ];
    case 'cities':
      return [
        {
          label: 'Visible Cities',
          value: items.length,
          format: 'integer',
          note: 'Matching city rows'
        },
        {
          label: 'Stored Population',
          value: sumNumericField(items, 'population'),
          format: 'compact',
          note: 'Sum of City.population'
        },
        {
          label: 'Stored Area',
          value: sumNumericField(items, 'area_sq_km'),
          format: 'areaCompact',
          note: 'Sum of City.area_sq_km'
        },
        {
          label: 'District Links',
          value: countDistinctField(items, 'district_id'),
          format: 'integer',
          note: 'Distinct district_id values'
        }
      ];
    case 'municipalities':
      return [
        {
          label: 'Visible Municipalities',
          value: items.length,
          format: 'integer',
          note: 'Matching municipality rows'
        },
        {
          label: 'Transport Budget',
          value: sumNumericField(items, 'transport_budget'),
          format: 'currencyCompact',
          note: 'Sum of Municipality.transport_budget'
        },
        {
          label: 'Employee Budget',
          value: sumNumericField(items, 'employee_budget'),
          format: 'currencyCompact',
          note: 'Sum of Municipality.employee_budget'
        },
        {
          label: 'City Links',
          value: countDistinctField(items, 'city_id'),
          format: 'integer',
          note: 'Distinct city_id values'
        }
      ];
    case 'wards':
      return [
        {
          label: 'Visible Wards',
          value: items.length,
          format: 'integer',
          note: 'Matching ward rows'
        },
        {
          label: 'Stored Population',
          value: sumNumericField(items, 'population'),
          format: 'compact',
          note: 'Sum of Ward.population'
        },
        {
          label: 'Stored Area',
          value: sumNumericField(items, 'ward_area'),
          format: 'areaCompact',
          note: 'Sum of Ward.ward_area'
        },
        {
          label: 'Municipality Links',
          value: countDistinctField(items, 'municipality_id'),
          format: 'integer',
          note: 'Distinct municipality_id values'
        }
      ];
    default:
      return [
        {
          label: 'Visible Rows',
          value: items.length,
          format: 'integer',
          note: 'Matching records'
        }
      ];
  }
}

function renderMetricCards(metricCards) {
  return `
    <section class="metrics-grid">
      ${metricCards
        .map(
          (metricCard) => `
            <article class="surface metric-card">
              <span>${escapeHtml(metricCard.label)}</span>
              <strong data-animate-number="${metricCard.value}" data-format="${metricCard.format || 'integer'}">0</strong>
              <p>${escapeHtml(metricCard.note)}</p>
            </article>
          `
        )
        .join('')}
    </section>
  `;
}

function renderHero(route, selectedContext, breadcrumbs, backTarget) {
  const contextLabel = selectedContext
    ? `${route.config.plural} inside ${getEntityLabel(selectedContext.level, selectedContext.entity)}`
    : `All ${route.config.plural}`;
  const note = 'Summary tiles and row cards on this page use fields stored directly on the current table or its direct foreign-key link.';

  return `
    <section class="surface hero-panel">
      <div class="hero-copy">
        <div class="breadcrumb">
          ${breadcrumbs
            .map(
              (crumb) => `
                <button class="breadcrumb-link" data-breadcrumb-path="${crumb.path}" data-breadcrumb-query='${JSON.stringify(
                  crumb.query || {}
                )}'>${escapeHtml(crumb.label)}</button>
              `
            )
            .join('<span class="breadcrumb-separator">&gt;</span>')}
        </div>
        <p class="eyebrow">SPA Drill-Down Route</p>
        <h1>${escapeHtml(contextLabel)}</h1>
        <p>${escapeHtml(route.config.description)} ${escapeHtml(note)}</p>
      </div>
      <div class="hero-actions">
        ${
          backTarget
            ? `<button class="secondary-button" id="backButton">${escapeHtml(backTarget.label || 'Back')}</button>`
            : ''
        }
        <div class="hero-chip">
          <span>Current route</span>
          <strong>${escapeHtml(route.path)}</strong>
        </div>
      </div>
    </section>
  `;
}

function getSearchPlaceholder(route) {
  switch (route.key) {
    case 'countries':
    case 'states':
      return `Start with a name or capital, then apply`;
    case 'districts':
      return `Start with a district name or headquarters`;
    case 'municipalities':
      return `Start with a municipality name or mayor`;
    default:
      return `Start with a ${route.config.singular.toLowerCase()} name`;
  }
}

function getSliderStep(maxValue) {
  return Math.max(1, Math.round(maxValue / 120));
}

function getActiveFilterChips(view, bounds) {
  const chips = [];

  if (view.searchTerm.trim()) {
    chips.push(`Starts with "${view.searchTerm.trim()}"`);
  }

  if (view.populationFloor > 0) {
    chips.push(`Population at least ${formatCompact(view.populationFloor)}`);
  }

  if (view.areaCeiling < bounds.maxArea) {
    chips.push(`Area up to ${formatArea(view.areaCeiling)}`);
  }

  if (view.initialGroup !== 'all') {
    chips.push(`Starts with ${view.initialGroup.toUpperCase()}`);
  }

  return chips;
}

function renderFilterBar(route, view, bounds, visibleCount, totalCount) {
  const activeChips = getActiveFilterChips(view, bounds);
  const populationStep = getSliderStep(bounds.maxPopulation);
  const areaStep = getSliderStep(bounds.maxArea);

  return `
    <section class="surface controls-panel">
      <div class="filters-header">
        <div>
          <p class="eyebrow">Refine This Page</p>
          <h3>${escapeHtml(route.config.plural)} filters</h3>
          <p class="filters-copy">Type a starting value, then apply it when you are ready. The page search now matches only from the beginning of a name or supporting field.</p>
        </div>
        <div class="filters-status">
          <strong>${visibleCount} of ${totalCount} visible</strong>
          <div class="filter-chip-row">
            ${
              activeChips.length
                ? activeChips.map((chip) => `<span class="filter-chip">${escapeHtml(chip)}</span>`).join('')
                : '<span class="filter-chip is-muted">No extra filters applied</span>'
            }
          </div>
        </div>
      </div>

      <div class="filters-grid">
        <div class="control-card control-card-wide">
          <label for="localSearch">Page search</label>
          <p class="control-help">Type the beginning of a name, capital, headquarters, or mayor, then click Apply filter.</p>
          <div class="filter-search-row">
            <input
              id="localSearch"
              type="search"
              value="${escapeHtml(view.searchDraft)}"
              placeholder="${escapeHtml(getSearchPlaceholder(route))}"
            />
            <button class="secondary-button control-search-button" id="applySearchFilter">Apply Filter</button>
          </div>
        </div>

        <div class="control-card">
          <label for="populationFloor">Minimum population</label>
          <p class="control-help">Hide smaller entries and keep only places at or above this population.</p>
          <input
            type="range"
            id="populationFloor"
            min="0"
            max="${bounds.maxPopulation}"
            step="${populationStep}"
            value="${view.populationFloor}"
          />
          <div class="range-values">
            <span>0</span>
            <strong>${formatCompact(view.populationFloor)}+</strong>
            <span>${formatCompact(bounds.maxPopulation)}</span>
          </div>
        </div>

        <div class="control-card">
          <label for="areaCeiling">Maximum area</label>
          <p class="control-help">Use this to hide the largest entries and focus on smaller footprints.</p>
          <input
            type="range"
            id="areaCeiling"
            min="0"
            max="${Math.ceil(bounds.maxArea)}"
            step="${areaStep}"
            value="${Math.round(view.areaCeiling)}"
          />
          <div class="range-values">
            <span>0</span>
            <strong>Up to ${formatArea(view.areaCeiling)}</strong>
            <span>${formatArea(bounds.maxArea)}</span>
          </div>
        </div>

        <div class="control-card">
          <label for="initialFilter">Starts with</label>
          <p class="control-help">Quickly limit the page to names that begin within a letter range.</p>
          <select id="initialFilter">
            <option value="all" ${view.initialGroup === 'all' ? 'selected' : ''}>Any letter</option>
            <option value="a-f" ${view.initialGroup === 'a-f' ? 'selected' : ''}>A to F</option>
            <option value="g-l" ${view.initialGroup === 'g-l' ? 'selected' : ''}>G to L</option>
            <option value="m-r" ${view.initialGroup === 'm-r' ? 'selected' : ''}>M to R</option>
            <option value="s-z" ${view.initialGroup === 's-z' ? 'selected' : ''}>S to Z</option>
          </select>
        </div>

        <div class="control-card control-card-actions">
          <span class="control-label">Actions</span>
          <p class="control-help">Reset this page back to the default view or export only the rows you are looking at.</p>
          <div class="control-actions">
            <button class="secondary-button" id="clearFilters">Reset Filters</button>
            <button class="primary-button" id="exportCsv">Export CSV</button>
          </div>
        </div>
      </div>
    </section>
  `;
}

function getTableColumns(routeKey) {
  switch (routeKey) {
    case 'continents':
      return [
        { key: 'title', label: 'Continent', render: (row) => row._title, sortValue: (row) => row._title },
        {
          key: 'area',
          label: 'Area',
          render: (row) => formatArea(row.area_sq_km),
          sortValue: (row) => row.area_sq_km
        },
        {
          key: 'countries',
          label: 'Countries',
          render: (row) => String(row.no_of_countries),
          sortValue: (row) => row.no_of_countries
        },
        {
          key: 'id',
          label: 'Continent ID',
          render: (row) => String(row.continent_id),
          sortValue: (row) => row.continent_id
        }
      ];
    case 'countries':
      return [
        { key: 'title', label: 'Country', render: (row) => row._title, sortValue: (row) => row._title },
        { key: 'capital', label: 'Capital', render: (row) => row.capital, sortValue: (row) => row.capital },
        {
          key: 'continent',
          label: 'Continent',
          render: (row) => getRouteLinkLabel(routeKey, row),
          sortValue: (row) => getRouteLinkLabel(routeKey, row)
        },
        {
          key: 'id',
          label: 'Country ID',
          render: (row) => String(row.country_id),
          sortValue: (row) => row.country_id
        }
      ];
    case 'states':
      return [
        { key: 'title', label: 'State', render: (row) => row._title, sortValue: (row) => row._title },
        { key: 'capital', label: 'Capital', render: (row) => row.capital, sortValue: (row) => row.capital },
        {
          key: 'country',
          label: 'Country',
          render: (row) => getRouteLinkLabel(routeKey, row),
          sortValue: (row) => getRouteLinkLabel(routeKey, row)
        },
        {
          key: 'id',
          label: 'State ID',
          render: (row) => String(row.state_id),
          sortValue: (row) => row.state_id
        }
      ];
    case 'districts':
      return [
        { key: 'title', label: 'District', render: (row) => row._title, sortValue: (row) => row._title },
        {
          key: 'headquarters',
          label: 'Headquarters',
          render: (row) => row.headquarters,
          sortValue: (row) => row.headquarters
        },
        {
          key: 'state',
          label: 'State',
          render: (row) => getRouteLinkLabel(routeKey, row),
          sortValue: (row) => getRouteLinkLabel(routeKey, row)
        },
        {
          key: 'id',
          label: 'District ID',
          render: (row) => String(row.district_id),
          sortValue: (row) => row.district_id
        }
      ];
    case 'cities':
      return [
        { key: 'title', label: 'City', render: (row) => row._title, sortValue: (row) => row._title },
        { key: 'area', label: 'Area', render: (row) => formatArea(row.area_sq_km), sortValue: (row) => row.area_sq_km },
        {
          key: 'population',
          label: 'Population',
          render: (row) => formatNumber(row.population),
          sortValue: (row) => row.population
        },
        {
          key: 'district',
          label: 'District',
          render: (row) => getRouteLinkLabel(routeKey, row),
          sortValue: (row) => getRouteLinkLabel(routeKey, row)
        }
      ];
    case 'municipalities':
      return [
        { key: 'title', label: 'Municipality', render: (row) => row._title, sortValue: (row) => row._title },
        { key: 'mayor', label: 'Mayor', render: (row) => row.mayor_name, sortValue: (row) => row.mayor_name },
        {
          key: 'transport',
          label: 'Transport Budget',
          render: (row) => formatCurrency(row.transport_budget),
          sortValue: (row) => row.transport_budget
        },
        {
          key: 'employee',
          label: 'Employee Budget',
          render: (row) => formatCurrency(row.employee_budget),
          sortValue: (row) => row.employee_budget
        }
      ];
    case 'wards':
      return [
        {
          key: 'title',
          label: 'Ward',
          render: (row) => `Ward ${row.ward_number}`,
          sortValue: (row) => row.ward_number
        },
        {
          key: 'population',
          label: 'Population',
          render: (row) => formatNumber(row.population),
          sortValue: (row) => row.population
        },
        {
          key: 'area',
          label: 'Area',
          render: (row) => formatArea(row.ward_area),
          sortValue: (row) => row.ward_area
        },
        {
          key: 'municipality',
          label: 'Municipality',
          render: (row) => getRouteLinkLabel(routeKey, row),
          sortValue: (row) => getRouteLinkLabel(routeKey, row)
        }
      ];
    default:
      return [];
  }
}

function sortRows(rows, columns, view) {
  const targetColumn = columns.find((column) => column.key === view.sortKey) || columns[0];
  const direction = view.sortDirection === 'desc' ? -1 : 1;

  return [...rows].sort((left, right) => {
    const leftValue = targetColumn.sortValue(left);
    const rightValue = targetColumn.sortValue(right);

    if (typeof leftValue === 'string' || typeof rightValue === 'string') {
      return String(leftValue).localeCompare(String(rightValue)) * direction;
    }
    return (leftValue - rightValue) * direction;
  });
}

function summarizeScope(items) {
  return items.reduce(
    (summary, item) => ({
      count: summary.count + 1,
      population: summary.population + item._population,
      area: summary.area + item._area,
      transport: summary.transport + item._budgetTransport,
      employee: summary.employee + item._budgetEmployee
    }),
    { count: 0, population: 0, area: 0, transport: 0, employee: 0 }
  );
}

function renderContentSkeleton(routeConfig) {
  return `
    ${renderMetricCards(buildSummaryCards(routeConfig.key, []))}
    <section class="surface empty-state">
      <h3>No records available</h3>
      <p>Try a different route or choose an entity from the tree view to drill into a populated branch.</p>
    </section>
  `;
}

function mergeBounds(boundsList) {
  if (!boundsList.length) {
    return null;
  }

  return boundsList.reduce(
    (merged, bounds) => [
      [Math.min(merged[0][0], bounds[0][0]), Math.min(merged[0][1], bounds[0][1])],
      [Math.max(merged[1][0], bounds[1][0]), Math.max(merged[1][1], bounds[1][1])]
    ],
    [
      [boundsList[0][0][0], boundsList[0][0][1]],
      [boundsList[0][1][0], boundsList[0][1][1]]
    ]
  );
}

function collectCitiesFromEntity(levelKey, entityId) {
  switch (levelKey) {
    case 'continents': {
      const countries = state.store.relations.countriesByContinent.get(entityId) || [];
      return countries.flatMap((country) => collectCitiesFromEntity('countries', country.country_id));
    }
    case 'countries': {
      const states = state.store.relations.statesByCountry.get(entityId) || [];
      return states.flatMap((stateRow) => collectCitiesFromEntity('states', stateRow.state_id));
    }
    case 'states': {
      const districts = state.store.relations.districtsByState.get(entityId) || [];
      return districts.flatMap((district) => collectCitiesFromEntity('districts', district.district_id));
    }
    case 'districts':
      return state.store.relations.citiesByDistrict.get(entityId) || [];
    case 'cities': {
      const city = state.store.byId.cities.get(entityId);
      return city ? [city] : [];
    }
    case 'municipalities': {
      const municipality = state.store.byId.municipalities.get(entityId);
      if (!municipality) {
        return [];
      }
      const city = state.store.byId.cities.get(municipality.city_id);
      return city ? [city] : [];
    }
    default:
      return [];
  }
}

function dedupeCities(cities) {
  const seen = new Set();
  return cities.filter((city) => {
    if (seen.has(city.city_id)) {
      return false;
    }
    seen.add(city.city_id);
    return true;
  });
}

function buildMapPayload(route, filteredItems, selectedContext) {
  const previewBounds = state.previewNode?.bounds || null;
  const entityBounds = previewBounds || selectedContext?.entity?.bounds || null;

  let focusBounds = entityBounds;
  let candidateCities = [];

  if (state.previewNode && route.key !== 'cities') {
    candidateCities = collectCitiesFromEntity(route.key, state.previewNode._id);
  } else if (selectedContext?.entity) {
    const idField = ROUTES_BY_KEY[selectedContext.level].idField;
    candidateCities = collectCitiesFromEntity(selectedContext.level, selectedContext.entity[idField]);
  } else {
    candidateCities = filteredItems.flatMap((item) => collectCitiesFromEntity(route.key, item._id));
  }

  if (!candidateCities.length && route.key === 'cities') {
    candidateCities = filteredItems;
  }
  if (!candidateCities.length && route.key === 'municipalities' && selectedContext?.entity) {
    candidateCities = [selectedContext.entity];
  }
  if (!candidateCities.length && route.key === 'wards' && selectedContext?.entity) {
    const city = state.store.byId.cities.get(selectedContext.entity.city_id);
    candidateCities = city ? [city] : [];
  }

  const uniqueCities = dedupeCities(candidateCities);
  const markers = uniqueCities.map((city) => ({
    city_id: city.city_id,
    label: city.city_name,
    subtitle: `${formatCompact(city.population)} people - ${formatArea(city.area_sq_km)}`,
    latitude: city.latitude,
    longitude: city.longitude,
    emphasis:
      (selectedContext?.level === 'cities' && selectedContext.entity.city_id === city.city_id) ||
      (route.key === 'municipalities' && Number(route.query.city_id) === city.city_id)
  }));

  if (!focusBounds) {
    const bounds = filteredItems.map((item) => item.bounds).filter(Boolean);
    focusBounds = bounds.length ? mergeBounds(bounds) : null;
  }

  return {
    focusBounds,
    highlightBounds: focusBounds,
    markers
  };
}

function buildChartPayload(route, items, selectedContext) {
  const topByPopulation = [...items]
    .sort((left, right) => right._population - left._population)
    .slice(0, 8);
  const topByArea = [...items].sort((left, right) => right._area - left._area).slice(0, 6);
  const budgetBase =
    route.key === 'wards' && selectedContext?.entity
      ? getMetricMap('budget', 'municipalities').get(selectedContext.entity.municipality_id) || {
          transport: 0,
          employee: 0
        }
      : summarizeScope(items);

  return {
    populationData: {
      labels: topByPopulation.map((item) => item._title),
      values: topByPopulation.map((item) => item._population)
    },
    areaData: {
      labels: topByArea.map((item) => item._title),
      values: topByArea.map((item) => item._area)
    },
    budgetData: {
      transport: budgetBase.transport,
      employee: budgetBase.employee
    }
  };
}

function buildTreeNode(levelKey, entity) {
  const nodeKey = `${levelKey}:${entity[ROUTES_BY_KEY[levelKey].idField]}`;
  const nextLevel = ROUTE_DEFINITIONS.find((definition) => definition.key === levelKey)?.nextPath;
  return {
    nodeKey,
    levelKey,
    levelLabel: ROUTES_BY_KEY[levelKey].singular,
    label: getEntityLabel(levelKey, entity),
    entity,
    hasChildren: Boolean(nextLevel),
    ...getNodeNavigationTarget(levelKey, entity)
  };
}

function getTreeChildren(node) {
  switch (node.levelKey) {
    case 'continents':
      return (state.store.relations.countriesByContinent.get(node.entity.continent_id) || []).map((entity) =>
        buildTreeNode('countries', entity)
      );
    case 'countries':
      return (state.store.relations.statesByCountry.get(node.entity.country_id) || []).map((entity) =>
        buildTreeNode('states', entity)
      );
    case 'states':
      return (state.store.relations.districtsByState.get(node.entity.state_id) || []).map((entity) =>
        buildTreeNode('districts', entity)
      );
    case 'districts':
      return (state.store.relations.citiesByDistrict.get(node.entity.district_id) || []).map((entity) =>
        buildTreeNode('cities', entity)
      );
    case 'cities':
      return (state.store.relations.municipalitiesByCity.get(node.entity.city_id) || []).map((entity) =>
        buildTreeNode('municipalities', entity)
      );
    case 'municipalities':
      return (state.store.relations.wardsByMunicipality.get(node.entity.municipality_id) || []).map((entity) =>
        buildTreeNode('wards', entity)
      );
    default:
      return [];
  }
}

function renderTree(route, selectedContext) {
  const rootNodes = state.store.continents.map((continent) => buildTreeNode('continents', continent));
  const selectedNodes = new Set(
    (selectedContext ? buildEntityChain(selectedContext.level, selectedContext.entity) : []).map(
      (entry) => `${entry.level}:${entry.entity[ROUTES_BY_KEY[entry.level].idField]}`
    )
  );

  selectedNodes.forEach((nodeKey) => state.expandedTree.add(nodeKey));

  const registry = new Map();
  const collectNodes = (nodes) => {
    nodes.forEach((node) => {
      registry.set(node.nodeKey, node);
      if (state.expandedTree.has(node.nodeKey) && node.hasChildren) {
        collectNodes(getTreeChildren(node));
      }
    });
  };
  collectNodes(rootNodes);

  renderTreeView(treeRoot, {
    rootNodes,
    expandedNodes: state.expandedTree,
    selectedNodes,
    getChildren: (node) => {
      const children = getTreeChildren(node);
      children.forEach((child) => registry.set(child.nodeKey, child));
      return children;
    },
    findNode: (nodeKey) => registry.get(nodeKey),
    onToggle: (nodeKey) => {
      if (state.expandedTree.has(nodeKey)) {
        state.expandedTree.delete(nodeKey);
      } else {
        state.expandedTree.add(nodeKey);
      }
      renderTree(route, selectedContext);
    },
    onNavigate: (node) => {
      if (!node) {
        return;
      }
      state.router.navigate(node.path, node.query);
    }
  });
}

function renderSearchSuggestions(results) {
  if (!results.length) {
    searchSuggestionsRoot.innerHTML = '';
    searchSuggestionsRoot.classList.remove('is-open');
    return;
  }

  searchSuggestionsRoot.innerHTML = results
    .map(
      (result, index) => `
        <button class="search-result ${index === state.searchActiveIndex ? 'is-active' : ''}" data-search-index="${index}">
          <strong>${escapeHtml(result.label)}</strong>
          <span>${escapeHtml(result.subtitle)}</span>
        </button>
      `
    )
    .join('');
  searchSuggestionsRoot.classList.add('is-open');

  searchSuggestionsRoot.querySelectorAll('[data-search-index]').forEach((button) => {
    button.addEventListener('click', () => {
      const result = results[Number(button.getAttribute('data-search-index'))];
      selectSearchResult(result);
    });
  });
}

function buildSearchIndex() {
  const countries = state.store.countries.map((country) => {
    const continent = state.store.byId.continents.get(country.continent_id);
    return {
      label: country.country_name,
      subtitle: `Country - ${continent?.continent_name || 'Unknown continent'}`,
      path: '/states',
      query: { country_id: country.country_id }
    };
  });

  const cities = state.store.cities.map((city) => {
    const district = state.store.byId.districts.get(city.district_id);
    const stateRow = district ? state.store.byId.states.get(district.state_id) : null;
    return {
      label: city.city_name,
      subtitle: `City - ${district?.district_name || 'Unknown district'}, ${stateRow?.state_name || ''}`.trim(),
      path: '/municipalities',
      query: { city_id: city.city_id }
    };
  });

  return [...countries, ...cities];
}

function updateSearchResults() {
  const query = globalSearchInput.value.trim().toLowerCase();
  if (!query) {
    state.searchResults = [];
    renderSearchSuggestions([]);
    return;
  }

  const results = buildSearchIndex()
    .filter((entry) => entry.label.toLowerCase().includes(query))
    .sort((left, right) => {
      const leftStarts = left.label.toLowerCase().startsWith(query);
      const rightStarts = right.label.toLowerCase().startsWith(query);
      if (leftStarts !== rightStarts) {
        return leftStarts ? -1 : 1;
      }
      return left.label.localeCompare(right.label);
    })
    .slice(0, 8);

  state.searchActiveIndex = 0;
  state.searchResults = results;
  renderSearchSuggestions(results);
}

function selectSearchResult(result) {
  if (!result) {
    return;
  }
  globalSearchInput.value = '';
  state.searchResults = [];
  renderSearchSuggestions([]);
  state.router.navigate(result.path, result.query);
}

function exportCsv(columns, rows, fileLabel) {
  const header = columns.map((column) => `"${column.label}"`).join(',');
  const body = rows.map((row) => columns.map((column) => `"${column.render(row).replaceAll('"', '""')}"`).join(','));
  const csv = [header, ...body].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${fileLabel}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function animateCounters() {
  document.querySelectorAll('[data-animate-number]').forEach((element) => {
    const target = Number(element.getAttribute('data-animate-number'));
    const format = element.getAttribute('data-format');
    const duration = 700;
    const start = performance.now();
    const formatValue = (value) => {
      if (format === 'compact') {
        return formatCompact(value);
      }
      if (format === 'area') {
        return formatArea(value);
      }
      if (format === 'areaCompact') {
        return formatAreaCompact(value);
      }
      if (format === 'currency') {
        return formatCurrency(value);
      }
      if (format === 'currencyCompact') {
        return formatCurrency(value, true);
      }
      return formatNumber(value);
    };
    const finalText = formatValue(target);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.textContent = finalText;
      return;
    }

    const step = (timestamp) => {
      const progress = Math.min(1, (timestamp - start) / duration);
      const eased = 1 - (1 - progress) * (1 - progress);
      const value = target * eased;
      element.textContent = progress >= 1 ? finalText : formatValue(value);

      if (progress < 1) {
        requestAnimationFrame(step);
      }
    };

    requestAnimationFrame(step);
  });
}

function updateNavigation(route) {
  document.querySelectorAll('[data-nav-target]').forEach((button) => {
    button.classList.toggle('is-active', button.getAttribute('data-nav-target') === route.path);
  });
  topbarTitle.textContent = ROUTES_BY_KEY[route.key].plural;
}

function toggleSidebar(isOpen) {
  state.sidebarOpen = isOpen;
  document.body.classList.toggle('sidebar-open', isOpen);
  sidebar.classList.toggle('is-open', isOpen);
}

function updateViewForRoute(route, patch) {
  const key = getRouteKeyForCache(route);
  const current = state.viewByRoute.get(key);
  state.viewByRoute.set(key, {
    ...current,
    ...patch
  });
}

function navigateToItem(route, item) {
  if (!route.config.nextPath) {
    return;
  }

  state.router.navigate(route.config.nextPath, {
    [route.config.nextQueryKey]: item._id
  });
}

function wireStaticUi() {
  document.querySelectorAll('[data-nav-target]').forEach((button) => {
    button.addEventListener('click', () => {
      state.router.navigate(button.getAttribute('data-nav-target'), {});
      if (window.innerWidth <= 820) {
        toggleSidebar(false);
      }
    });
  });

  sidebarToggle.addEventListener('click', () => {
    toggleSidebar(!state.sidebarOpen);
  });

  globalSearchInput.addEventListener('input', updateSearchResults);
  globalSearchInput.addEventListener('keydown', (event) => {
    if (!state.searchResults.length) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      state.searchActiveIndex = Math.min(state.searchResults.length - 1, state.searchActiveIndex + 1);
      renderSearchSuggestions(state.searchResults);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      state.searchActiveIndex = Math.max(0, state.searchActiveIndex - 1);
      renderSearchSuggestions(state.searchResults);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      selectSearchResult(state.searchResults[state.searchActiveIndex]);
    } else if (event.key === 'Escape') {
      renderSearchSuggestions([]);
    }
  });

  document.addEventListener('click', (event) => {
    if (!searchSuggestionsRoot.contains(event.target) && event.target !== globalSearchInput) {
      renderSearchSuggestions([]);
    }
  });

  document.addEventListener('keydown', (event) => {
    const targetTag = document.activeElement?.tagName?.toLowerCase();
    const isTypingTarget = targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select';

    if (event.key === '/' && document.activeElement !== globalSearchInput) {
      event.preventDefault();
      globalSearchInput.focus();
    }
    if (event.altKey && event.key === 'ArrowLeft') {
      event.preventDefault();
      const selectedContext = getSelectedContext(state.route);
      const backTarget = getBackTarget(state.route, selectedContext);
      if (backTarget) {
        state.router.navigate(backTarget.path, backTarget.query || {});
      }
    }

    if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
      if (isTypingTarget) {
        return;
      }

      const cards = [...document.querySelectorAll('[data-card-index]')];
      if (!cards.length) {
        return;
      }

      if (event.key === 'Enter') {
        cards[state.keyboardCardIndex]?.click();
        return;
      }

      const columns = window.innerWidth > 960 ? 3 : window.innerWidth > 640 ? 2 : 1;
      if (event.key === 'ArrowRight') {
        state.keyboardCardIndex = Math.min(cards.length - 1, state.keyboardCardIndex + 1);
      } else if (event.key === 'ArrowLeft') {
        state.keyboardCardIndex = Math.max(0, state.keyboardCardIndex - 1);
      } else if (event.key === 'ArrowDown') {
        state.keyboardCardIndex = Math.min(cards.length - 1, state.keyboardCardIndex + columns);
      } else if (event.key === 'ArrowUp') {
        state.keyboardCardIndex = Math.max(0, state.keyboardCardIndex - columns);
      }
      cards[state.keyboardCardIndex]?.focus();
    }
  });
}

function renderRoute(route) {
  state.route = route;
  updateNavigation(route);
  state.mapManager?.destroy();
  state.chartManager?.destroy();
  state.previewNode = null;
  state.keyboardCardIndex = 0;

  const selectedContext = getSelectedContext(route);
  const breadcrumbs = buildBreadcrumbs(route, selectedContext);
  const backTarget = getBackTarget(route, selectedContext);
  const decoratedItems = decorateItems(route.key, getRouteItems(route));
  const view = getRouteView(route, decoratedItems);
  const filteredItems = applyFilters(route.key, decoratedItems, view);
  const columns = getTableColumns(route.key);
  const sortedItems = sortRows(filteredItems, columns, view);
  const summaryCards = buildSummaryCards(route.key, filteredItems);
  const bounds = {
    maxPopulation: Math.max(1, ...decoratedItems.map((item) => item._population)),
    maxArea: Math.max(1, ...decoratedItems.map((item) => item._area))
  };

  appRoot.innerHTML = `
    ${renderHero(route, selectedContext, breadcrumbs, backTarget)}
    ${
      decoratedItems.length
        ? `${renderMetricCards(summaryCards)}
          ${renderFilterBar(route, view, bounds, filteredItems.length, decoratedItems.length)}
          <section class="surface section-panel">
            <div class="section-header">
              <div>
                <p class="eyebrow">Entity Cards</p>
                <h3>${escapeHtml(route.config.plural)} overview</h3>
              </div>
              <p>${escapeHtml(route.config.description)}</p>
            </div>
            <div id="cardsGrid" class="cards-grid"></div>
          </section>

          <section class="analytics-grid">
            <article class="surface panel">
              <div class="section-header">
                <div>
                  <p class="eyebrow">Leaflet Map</p>
                  <h3>Geographic context</h3>
                </div>
                <p>City markers stay interactive at every drill-down level.</p>
              </div>
              <div id="mapContainer" class="map-shell"></div>
            </article>

            <article class="surface panel">
              <div class="section-header">
                <div>
                  <p class="eyebrow">Chart.js</p>
                  <h3>Dynamic aggregation views</h3>
                </div>
                <p>Population, area, and municipal budgets update instantly on navigation.</p>
              </div>
              <div class="chart-grid">
                <div class="chart-card">
                  <canvas id="populationChart"></canvas>
                </div>
                <div class="chart-card">
                  <canvas id="areaChart"></canvas>
                </div>
                <div class="chart-card">
                  <canvas id="budgetChart"></canvas>
                </div>
              </div>
            </article>
          </section>

          <section class="surface panel">
            <div class="section-header">
              <div>
                <p class="eyebrow">Table + Pagination</p>
                <h3>Operational data grid</h3>
              </div>
              <p>Sort, search, paginate, export, and click rows to drill further.</p>
            </div>
            <div id="tableContainer"></div>
          </section>`
        : renderContentSkeleton(route.config)
    }
  `;

  document.querySelectorAll('[data-breadcrumb-path]').forEach((button) => {
    button.addEventListener('click', () => {
      const path = button.getAttribute('data-breadcrumb-path');
      const query = JSON.parse(button.getAttribute('data-breadcrumb-query') || '{}');
      state.router.navigate(path, query);
    });
  });

  document.querySelector('#backButton')?.addEventListener('click', () => {
    state.router.navigate(backTarget.path, backTarget.query || {});
  });

  const applyLocalSearch = () => {
    const localSearchInput = document.querySelector('#localSearch');
    updateViewForRoute(route, {
      searchDraft: localSearchInput?.value || '',
      searchTerm: localSearchInput?.value.trim() || '',
      page: 1
    });
    renderRoute(route);
  };

  document.querySelector('#localSearch')?.addEventListener('input', (event) => {
    updateViewForRoute(route, {
      searchDraft: event.target.value
    });
  });

  document.querySelector('#localSearch')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      event.stopPropagation();
      applyLocalSearch();
    }
  });

  document.querySelector('#applySearchFilter')?.addEventListener('click', () => {
    applyLocalSearch();
  });

  document.querySelector('#populationFloor')?.addEventListener('input', (event) => {
    updateViewForRoute(route, { populationFloor: Number(event.target.value), page: 1 });
    renderRoute(route);
  });

  document.querySelector('#areaCeiling')?.addEventListener('input', (event) => {
    updateViewForRoute(route, { areaCeiling: Number(event.target.value), page: 1 });
    renderRoute(route);
  });

  document.querySelector('#initialFilter')?.addEventListener('change', (event) => {
    updateViewForRoute(route, {
      initialGroup: event.target.value,
      page: 1
    });
    renderRoute(route);
  });

  document.querySelector('#clearFilters')?.addEventListener('click', () => {
    state.viewByRoute.delete(getRouteKeyForCache(route));
    renderRoute(route);
  });

  document.querySelector('#exportCsv')?.addEventListener('click', () => {
    exportCsv(columns, sortedItems, `${route.key}-${Date.now()}`);
  });

  if (decoratedItems.length) {
    renderEntityCards({
      container: document.querySelector('#cardsGrid'),
      items: sortedItems,
      singularLabel: route.config.singular,
      activeId: state.previewNode?._id,
      onCardClick: (item) => navigateToItem(route, item),
      onCardPreview: (item) => {
        state.previewNode = item;
        const mapPayload = buildMapPayload(route, sortedItems, selectedContext);
        state.mapManager?.render({
          ...mapPayload,
          onMarkerNavigate: (marker) =>
            state.router.navigate('/municipalities', { city_id: marker.city_id })
        });
      }
    });

    const tableState = renderDataTable({
      container: document.querySelector('#tableContainer'),
      columns,
      rows: sortedItems,
      sortState: {
        key: view.sortKey,
        direction: view.sortDirection
      },
      pagination: {
        page: view.page,
        pageSize: 7
      },
      onSort: (sortKey) => {
        const nextDirection =
          view.sortKey === sortKey && view.sortDirection === 'asc' ? 'desc' : 'asc';
        updateViewForRoute(route, {
          sortKey,
          sortDirection: nextDirection,
          page: 1
        });
        renderRoute(route);
      },
      onPageChange: (page) => {
        updateViewForRoute(route, { page });
        renderRoute(route);
      },
      onRowClick: (item) => navigateToItem(route, item)
    });

    if (tableState.currentPage !== view.page) {
      updateViewForRoute(route, { page: tableState.currentPage });
    }

    state.mapManager = new MapManager(document.querySelector('#mapContainer'));
    const mapPayload = buildMapPayload(route, sortedItems, selectedContext);
    state.mapManager.render({
      ...mapPayload,
      onMarkerNavigate: (marker) => state.router.navigate('/municipalities', { city_id: marker.city_id })
    });

    state.chartManager = new ChartManager({
      barCanvas: document.querySelector('#populationChart'),
      pieCanvas: document.querySelector('#areaChart'),
      doughnutCanvas: document.querySelector('#budgetChart')
    });
    const chartPayload = buildChartPayload(route, sortedItems, selectedContext);
    state.chartManager.update({
      populationTitle: `${route.config.plural} population distribution`,
      areaTitle: `${route.config.plural} area comparison`,
      budgetTitle: 'Municipality budget split',
      ...chartPayload
    });
  }

  renderTree(route, selectedContext);
  animateCounters();
}

async function bootstrap() {
  renderLoading();

  try {
    const datasets = await Promise.all(
      ROUTE_DEFINITIONS.map((routeDefinition) => fetchEntities(routeDefinition.path))
    );
    state.store = buildStore(
      Object.fromEntries(ROUTE_DEFINITIONS.map((routeDefinition, index) => [routeDefinition.key, datasets[index]]))
    );
    state.router = createRouter(renderRoute);
    wireStaticUi();
    renderRoute(state.router.current());
  } catch (error) {
    renderError(error.message);
  }
}

bootstrap();
