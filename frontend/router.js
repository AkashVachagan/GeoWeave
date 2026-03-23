export const ROUTE_DEFINITIONS = [
  {
    key: 'continents',
    path: '/continents',
    queryKey: null,
    idField: 'continent_id',
    nameField: 'continent_name',
    singular: 'Continent',
    plural: 'Continents',
    currentEntityLevel: 'continent',
    contextEntityLevel: null,
    nextPath: '/countries',
    nextQueryKey: 'continent_id',
    backTarget: null,
    description: 'Start at the top of the hierarchy and compare normalized continent records.'
  },
  {
    key: 'countries',
    path: '/countries',
    queryKey: 'continent_id',
    idField: 'country_id',
    nameField: 'country_name',
    singular: 'Country',
    plural: 'Countries',
    currentEntityLevel: 'country',
    contextEntityLevel: 'continent',
    nextPath: '/states',
    nextQueryKey: 'country_id',
    backTarget: {
      path: '/continents',
      label: 'Back to Continents'
    },
    description: 'Inspect stored country names, capitals, and continent links in the country table.'
  },
  {
    key: 'states',
    path: '/states',
    queryKey: 'country_id',
    idField: 'state_id',
    nameField: 'state_name',
    singular: 'State',
    plural: 'States',
    currentEntityLevel: 'state',
    contextEntityLevel: 'country',
    nextPath: '/districts',
    nextQueryKey: 'state_id',
    backTarget: {
      path: '/countries',
      label: 'Back to Countries',
      queryFromContextField: 'continent_id'
    },
    description: 'Traverse stored state names, capitals, and country links across the state table.'
  },
  {
    key: 'districts',
    path: '/districts',
    queryKey: 'state_id',
    idField: 'district_id',
    nameField: 'district_name',
    singular: 'District',
    plural: 'Districts',
    currentEntityLevel: 'district',
    contextEntityLevel: 'state',
    nextPath: '/cities',
    nextQueryKey: 'district_id',
    backTarget: {
      path: '/states',
      label: 'Back to States',
      queryFromContextField: 'country_id'
    },
    description: 'Compare stored district names, headquarters, and state links in the district table.'
  },
  {
    key: 'cities',
    path: '/cities',
    queryKey: 'district_id',
    idField: 'city_id',
    nameField: 'city_name',
    singular: 'City',
    plural: 'Cities',
    currentEntityLevel: 'city',
    contextEntityLevel: 'district',
    nextPath: '/municipalities',
    nextQueryKey: 'city_id',
    backTarget: {
      path: '/districts',
      label: 'Back to Districts',
      queryFromContextField: 'state_id'
    },
    description: 'Analyze the only directly stored urban population layer together with city area values.'
  },
  {
    key: 'municipalities',
    path: '/municipalities',
    queryKey: 'city_id',
    idField: 'municipality_id',
    nameField: 'municipality_name',
    singular: 'Municipality',
    plural: 'Municipalities',
    currentEntityLevel: 'municipality',
    contextEntityLevel: 'city',
    nextPath: '/wards',
    nextQueryKey: 'municipality_id',
    backTarget: {
      path: '/cities',
      label: 'Back to Cities',
      queryFromContextField: 'district_id'
    },
    description: 'Review stored municipality budgets, mayor fields, and city links.'
  },
  {
    key: 'wards',
    path: '/wards',
    queryKey: 'municipality_id',
    idField: 'ward_id',
    nameField: 'ward_number',
    singular: 'Ward',
    plural: 'Wards',
    currentEntityLevel: 'ward',
    contextEntityLevel: 'municipality',
    nextPath: null,
    nextQueryKey: null,
    backTarget: {
      path: '/municipalities',
      label: 'Back to Municipalities',
      queryFromContextField: 'city_id'
    },
    description: 'Finish at the most granular administrative unit and inspect ward-level population and area.'
  }
];

export const ROUTES_BY_KEY = Object.fromEntries(
  ROUTE_DEFINITIONS.map((route) => [route.key, route])
);

export const ROUTES_BY_PATH = Object.fromEntries(
  ROUTE_DEFINITIONS.map((route) => [route.path, route])
);

export function buildUrl(path, query = {}) {
  const url = new URL(path, window.location.origin);
  Object.entries(query).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.set(key, value);
    }
  });
  return `${url.pathname}${url.search}`;
}

export function parseRoute(locationLike = window.location) {
  const path = ROUTES_BY_PATH[locationLike.pathname]
    ? locationLike.pathname
    : '/continents';
  const config = ROUTES_BY_PATH[path];
  const query = Object.fromEntries(new URLSearchParams(locationLike.search).entries());
  return {
    key: config.key,
    path,
    query,
    config
  };
}

export function createRouter(onChange) {
  const handleNavigation = () => onChange(parseRoute(window.location));
  window.addEventListener('popstate', handleNavigation);

  return {
    current() {
      return parseRoute(window.location);
    },
    navigate(path, query = {}, options = {}) {
      const url = buildUrl(path, query);
      if (options.replace) {
        window.history.replaceState({}, '', url);
      } else {
        window.history.pushState({}, '', url);
      }
      onChange(parseRoute(window.location));
    },
    destroy() {
      window.removeEventListener('popstate', handleNavigation);
    }
  };
}
