# Estadios 3D — Visualización Interactiva

Aplicación web interactiva en 3D para explorar la arquitectura, secciones, palcos y asientos de los estadios **Estadio Akron** y **Estadio Nemesio Diez**, desarrollada con React, TypeScript, Vite y Three.js (`@react-three/fiber`).

## Proyectos incluidos

- **`estadio-akron/`** — Modelo 3D interactivo del Estadio Akron (puerto `5173`).
- **`estadio-nemesio-diez/`** — Modelo 3D interactivo del Estadio Nemesio Diez (puerto `5174`).

## Tecnologías

- **Frontend:** React 18, TypeScript, Vite
- **Gráficos 3D:** Three.js, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- **UI & Iconos:** `lucide-react`

## Instalación y ejecución

Cada estadio se ejecuta de forma independiente:

```bash
# Estadio Akron
cd estadio-akron
npm install
npm run dev

# Estadio Nemesio Diez
cd estadio-nemesio-diez
npm install
npm run dev
```

Para generar el build de producción en cualquiera de los dos proyectos:

```bash
npm run build
```
