const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { buildSeedData } = require('./seedData');

const DATABASE_PATH = path.join(__dirname, 'database.db');
let cachedMetadata = null;

function createDatabaseConnection() {
  const db = new DatabaseSync(DATABASE_PATH);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = DELETE;');
  db.exec('PRAGMA synchronous = NORMAL;');
  return db;
}

function initializeSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Continent (
      continent_id INTEGER PRIMARY KEY,
      continent_name TEXT NOT NULL,
      area_sq_km REAL NOT NULL,
      no_of_countries INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Country (
      country_id INTEGER PRIMARY KEY,
      country_name TEXT NOT NULL,
      capital TEXT NOT NULL,
      continent_id INTEGER NOT NULL,
      FOREIGN KEY (continent_id) REFERENCES Continent(continent_id)
    );

    CREATE TABLE IF NOT EXISTS State (
      state_id INTEGER PRIMARY KEY,
      state_name TEXT NOT NULL,
      capital TEXT NOT NULL,
      country_id INTEGER NOT NULL,
      FOREIGN KEY (country_id) REFERENCES Country(country_id)
    );

    CREATE TABLE IF NOT EXISTS District (
      district_id INTEGER PRIMARY KEY,
      district_name TEXT NOT NULL,
      headquarters TEXT NOT NULL,
      state_id INTEGER NOT NULL,
      FOREIGN KEY (state_id) REFERENCES State(state_id)
    );

    CREATE TABLE IF NOT EXISTS City (
      city_id INTEGER PRIMARY KEY,
      city_name TEXT NOT NULL,
      area_sq_km REAL NOT NULL,
      population INTEGER NOT NULL,
      district_id INTEGER NOT NULL,
      FOREIGN KEY (district_id) REFERENCES District(district_id)
    );

    CREATE TABLE IF NOT EXISTS Municipality (
      municipality_id INTEGER PRIMARY KEY,
      municipality_name TEXT NOT NULL,
      mayor_name TEXT NOT NULL,
      transport_budget INTEGER NOT NULL,
      employee_budget INTEGER NOT NULL,
      city_id INTEGER NOT NULL,
      FOREIGN KEY (city_id) REFERENCES City(city_id)
    );

    CREATE TABLE IF NOT EXISTS Ward (
      ward_id INTEGER PRIMARY KEY,
      ward_number INTEGER NOT NULL,
      population INTEGER NOT NULL,
      ward_area REAL NOT NULL,
      municipality_id INTEGER NOT NULL,
      FOREIGN KEY (municipality_id) REFERENCES Municipality(municipality_id)
    );

    CREATE INDEX IF NOT EXISTS idx_country_continent_id ON Country (continent_id);
    CREATE INDEX IF NOT EXISTS idx_state_country_id ON State (country_id);
    CREATE INDEX IF NOT EXISTS idx_district_state_id ON District (state_id);
    CREATE INDEX IF NOT EXISTS idx_city_district_id ON City (district_id);
    CREATE INDEX IF NOT EXISTS idx_municipality_city_id ON Municipality (city_id);
    CREATE INDEX IF NOT EXISTS idx_ward_municipality_id ON Ward (municipality_id);
  `);
}

function clearExistingRows(db) {
  db.exec(`
    DELETE FROM Ward;
    DELETE FROM Municipality;
    DELETE FROM City;
    DELETE FROM District;
    DELETE FROM State;
    DELETE FROM Country;
    DELETE FROM Continent;
  `);
}

function seedDatabase(db, seedData = buildSeedData()) {
  cachedMetadata = seedData.metadata;

  db.exec('BEGIN;');

  try {
    clearExistingRows(db);

    const insertContinent = db.prepare(`
      INSERT INTO Continent (continent_id, continent_name, area_sq_km, no_of_countries)
      VALUES (?, ?, ?, ?)
    `);
    const insertCountry = db.prepare(`
      INSERT INTO Country (country_id, country_name, capital, continent_id)
      VALUES (?, ?, ?, ?)
    `);
    const insertState = db.prepare(`
      INSERT INTO State (state_id, state_name, capital, country_id)
      VALUES (?, ?, ?, ?)
    `);
    const insertDistrict = db.prepare(`
      INSERT INTO District (district_id, district_name, headquarters, state_id)
      VALUES (?, ?, ?, ?)
    `);
    const insertCity = db.prepare(`
      INSERT INTO City (city_id, city_name, area_sq_km, population, district_id)
      VALUES (?, ?, ?, ?, ?)
    `);
    const insertMunicipality = db.prepare(`
      INSERT INTO Municipality (
        municipality_id,
        municipality_name,
        mayor_name,
        transport_budget,
        employee_budget,
        city_id
      ) VALUES (?, ?, ?, ?, ?, ?)
    `);
    const insertWard = db.prepare(`
      INSERT INTO Ward (ward_id, ward_number, population, ward_area, municipality_id)
      VALUES (?, ?, ?, ?, ?)
    `);

    seedData.continents.forEach((row) =>
      insertContinent.run(row.continent_id, row.continent_name, row.area_sq_km, row.no_of_countries)
    );
    seedData.countries.forEach((row) =>
      insertCountry.run(row.country_id, row.country_name, row.capital, row.continent_id)
    );
    seedData.states.forEach((row) =>
      insertState.run(row.state_id, row.state_name, row.capital, row.country_id)
    );
    seedData.districts.forEach((row) =>
      insertDistrict.run(row.district_id, row.district_name, row.headquarters, row.state_id)
    );
    seedData.cities.forEach((row) =>
      insertCity.run(row.city_id, row.city_name, row.area_sq_km, row.population, row.district_id)
    );
    seedData.municipalities.forEach((row) =>
      insertMunicipality.run(
        row.municipality_id,
        row.municipality_name,
        row.mayor_name,
        row.transport_budget,
        row.employee_budget,
        row.city_id
      )
    );
    seedData.wards.forEach((row) =>
      insertWard.run(row.ward_id, row.ward_number, row.population, row.ward_area, row.municipality_id)
    );

    db.exec('COMMIT;');
  } catch (error) {
    db.exec('ROLLBACK;');
    throw error;
  }
}

function getRowCount(db, tableName) {
  return db.prepare(`SELECT COUNT(*) AS count FROM ${tableName}`).get().count;
}

function buildSeedFingerprint(seedData) {
  return JSON.stringify({
    continents: seedData.continents.map((row) => ({
      continent_id: row.continent_id,
      continent_name: row.continent_name,
      area_sq_km: row.area_sq_km,
      no_of_countries: row.no_of_countries
    })),
    countries: seedData.countries.map((row) => ({
      country_id: row.country_id,
      country_name: row.country_name,
      capital: row.capital,
      continent_id: row.continent_id
    })),
    states: seedData.states.map((row) => ({
      state_id: row.state_id,
      state_name: row.state_name,
      capital: row.capital,
      country_id: row.country_id
    })),
    districts: seedData.districts.map((row) => ({
      district_id: row.district_id,
      district_name: row.district_name,
      headquarters: row.headquarters,
      state_id: row.state_id
    })),
    cities: seedData.cities.map((row) => ({
      city_id: row.city_id,
      city_name: row.city_name,
      area_sq_km: row.area_sq_km,
      population: row.population,
      district_id: row.district_id
    })),
    municipalities: seedData.municipalities.map((row) => ({
      municipality_id: row.municipality_id,
      municipality_name: row.municipality_name,
      mayor_name: row.mayor_name,
      transport_budget: row.transport_budget,
      employee_budget: row.employee_budget,
      city_id: row.city_id
    })),
    wards: seedData.wards.map((row) => ({
      ward_id: row.ward_id,
      ward_number: row.ward_number,
      population: row.population,
      ward_area: row.ward_area,
      municipality_id: row.municipality_id
    }))
  });
}

function buildDatabaseFingerprint(db) {
  return JSON.stringify({
    continents: db
      .prepare(
        'SELECT continent_id, continent_name, area_sq_km, no_of_countries FROM Continent ORDER BY continent_id'
      )
      .all(),
    countries: db
      .prepare(
        'SELECT country_id, country_name, capital, continent_id FROM Country ORDER BY country_id'
      )
      .all(),
    states: db
      .prepare(
        'SELECT state_id, state_name, capital, country_id FROM State ORDER BY state_id'
      )
      .all(),
    districts: db
      .prepare(
        'SELECT district_id, district_name, headquarters, state_id FROM District ORDER BY district_id'
      )
      .all(),
    cities: db
      .prepare(
        'SELECT city_id, city_name, area_sq_km, population, district_id FROM City ORDER BY city_id'
      )
      .all(),
    municipalities: db
      .prepare(
        `SELECT municipality_id, municipality_name, mayor_name, transport_budget, employee_budget, city_id
         FROM Municipality
         ORDER BY municipality_id`
      )
      .all(),
    wards: db
      .prepare(
        'SELECT ward_id, ward_number, population, ward_area, municipality_id FROM Ward ORDER BY ward_id'
      )
      .all()
  });
}

function isSeedOutOfDate(db, seedData) {
  const expectedCounts = {
    Continent: seedData.continents.length,
    Country: seedData.countries.length,
    State: seedData.states.length,
    District: seedData.districts.length,
    City: seedData.cities.length,
    Municipality: seedData.municipalities.length,
    Ward: seedData.wards.length
  };

  const hasCountMismatch = Object.entries(expectedCounts).some(
    ([tableName, expectedCount]) => getRowCount(db, tableName) !== expectedCount
  );

  if (hasCountMismatch) {
    return true;
  }

  return buildDatabaseFingerprint(db) !== buildSeedFingerprint(seedData);
}

function initializeDatabase() {
  if (!fs.existsSync(path.dirname(DATABASE_PATH))) {
    fs.mkdirSync(path.dirname(DATABASE_PATH), { recursive: true });
  }

  const db = createDatabaseConnection();
  initializeSchema(db);

  const seedData = buildSeedData();
  cachedMetadata = seedData.metadata;

  if (isSeedOutOfDate(db, seedData)) {
    seedDatabase(db, seedData);
  }

  return db;
}

function getMetadata() {
  if (!cachedMetadata) {
    cachedMetadata = buildSeedData().metadata;
  }
  return cachedMetadata;
}

module.exports = {
  DATABASE_PATH,
  getMetadata,
  initializeDatabase
};
