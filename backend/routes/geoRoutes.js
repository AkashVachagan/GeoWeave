const express = require('express');
const { getMetadata } = require('../db');

const ENTITY_CONFIG = {
  continents: {
    path: '/continents',
    table: 'Continent',
    idField: 'continent_id',
    filterKey: null,
    sortBy: 'continent_name'
  },
  countries: {
    path: '/countries',
    table: 'Country',
    idField: 'country_id',
    filterKey: 'continent_id',
    sortBy: 'country_name'
  },
  states: {
    path: '/states',
    table: 'State',
    idField: 'state_id',
    filterKey: 'country_id',
    sortBy: 'state_name'
  },
  districts: {
    path: '/districts',
    table: 'District',
    idField: 'district_id',
    filterKey: 'state_id',
    sortBy: 'district_name'
  },
  cities: {
    path: '/cities',
    table: 'City',
    idField: 'city_id',
    filterKey: 'district_id',
    sortBy: 'city_name'
  },
  municipalities: {
    path: '/municipalities',
    table: 'Municipality',
    idField: 'municipality_id',
    filterKey: 'city_id',
    sortBy: 'municipality_name'
  },
  wards: {
    path: '/wards',
    table: 'Ward',
    idField: 'ward_id',
    filterKey: 'municipality_id',
    sortBy: 'ward_number'
  }
};

function wantsJson(req) {
  return req.get('X-API-Request') === '1' || req.query.format === 'json' || req.accepts(['json', 'html']) === 'json';
}

function augmentRows(entityKey, rows) {
  const metadata = getMetadata()[entityKey] || {};
  const idField = ENTITY_CONFIG[entityKey].idField;

  return rows.map((row) => ({
    ...row,
    ...(metadata[row[idField]] || {})
  }));
}

function createQuery(entityKey, filterValue) {
  const { table, filterKey, sortBy } = ENTITY_CONFIG[entityKey];

  if (!filterKey || filterValue === null || filterValue === undefined) {
    return {
      sql: `SELECT * FROM ${table} ORDER BY ${sortBy} ASC`,
      params: []
    };
  }

  return {
    sql: `SELECT * FROM ${table} WHERE ${filterKey} = ? ORDER BY ${sortBy} ASC`,
    params: [filterValue]
  };
}

function registerEntityRoute(app, db, frontendEntryPath, entityKey) {
  const config = ENTITY_CONFIG[entityKey];

  app.get(config.path, (req, res, next) => {
    if (!wantsJson(req)) {
      return res.sendFile(frontendEntryPath);
    }

    try {
      const filterValue = config.filterKey ? req.query[config.filterKey] : null;
      if (config.filterKey && filterValue !== undefined && Number.isNaN(Number(filterValue))) {
        return res.status(400).json({
          error: `Invalid ${config.filterKey}. Expected a numeric value.`
        });
      }

      const { sql, params } = createQuery(entityKey, filterValue);
      const rows = db.prepare(sql).all(...params);
      const data = augmentRows(entityKey, rows);

      return res.json({
        data,
        meta: {
          entity: entityKey,
          total: data.length,
          filterKey: config.filterKey,
          filterValue: filterValue ?? null
        }
      });
    } catch (error) {
      return next(error);
    }
  });
}

function createGeoRouter(app, db, frontendEntryPath) {
  Object.keys(ENTITY_CONFIG).forEach((entityKey) => {
    registerEntityRoute(app, db, frontendEntryPath, entityKey);
  });

  const router = express.Router();

  router.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      timestamp: new Date().toISOString()
    });
  });

  return router;
}

module.exports = {
  createGeoRouter,
  ENTITY_CONFIG,
  wantsJson
};
