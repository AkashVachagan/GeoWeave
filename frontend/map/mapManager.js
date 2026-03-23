export class MapManager {
  constructor(container) {
    this.container = container;
    this.map = null;
    this.layers = [];
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
      this.layers = [];
    }
  }

  ensureMap() {
    if (this.map || !window.L) {
      return;
    }

    this.map = window.L.map(this.container, {
      zoomControl: false,
      attributionControl: true
    });
    window.L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(this.map);
  }

  clearLayers() {
    this.layers.forEach((layer) => layer.remove());
    this.layers = [];
  }

  render({ focusBounds, markers, highlightBounds, onMarkerNavigate }) {
    if (!window.L) {
      this.container.innerHTML = `
        <div class="empty-state compact">
          <h3>Map unavailable</h3>
          <p>Leaflet did not load, so geographic context is temporarily disabled.</p>
        </div>
      `;
      return;
    }

    this.ensureMap();
    this.clearLayers();

    if (highlightBounds) {
      const rectangle = window.L.rectangle(highlightBounds, {
        color: '#d97706',
        weight: 2,
        fillColor: '#fb923c',
        fillOpacity: 0.16
      }).addTo(this.map);
      this.layers.push(rectangle);
    }

    markers.forEach((marker) => {
      const point = window.L.circleMarker([marker.latitude, marker.longitude], {
        radius: marker.emphasis ? 8 : 6,
        color: marker.emphasis ? '#0f766e' : '#2563eb',
        weight: 2,
        fillColor: marker.emphasis ? '#14b8a6' : '#60a5fa',
        fillOpacity: 0.9
      }).addTo(this.map);

      point.bindTooltip(marker.label, {
        direction: 'top',
        opacity: 0.92
      });
      point.bindPopup(`
        <div class="map-popup">
          <strong>${marker.label}</strong>
          <p>${marker.subtitle}</p>
        </div>
      `);
      point.on('mouseover', () => point.openPopup());
      point.on('click', () => onMarkerNavigate(marker));
      this.layers.push(point);
    });

    if (focusBounds) {
      this.map.fitBounds(focusBounds, { padding: [26, 26] });
    } else if (markers.length) {
      const group = window.L.featureGroup(this.layers);
      this.map.fitBounds(group.getBounds(), { padding: [32, 32] });
    } else {
      this.map.setView([20, 10], 2);
    }
  }
}
