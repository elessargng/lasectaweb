// Los dos servidores en PM2 (ver despliegue.sh). Cada uno arranca desde su carpeta:
// leen el .env de la raíz y Clocktower online busca las subidas junto a backend-web.
const path = require('path');
const raiz = path.resolve(__dirname, '..');

module.exports = {
  apps: [
    {
      name: 'lasecta-backend',
      cwd: path.join(raiz, 'backend-web'),
      script: 'dist/index.js',
    },
    {
      name: 'lasecta-botc',
      cwd: path.join(raiz, 'backend-botc'),
      script: 'dist/index.js',
    },
  ],
};
