import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { SEED_PATIENTS } from './src/data/seed'

// Publishes the dashboard's patient list at /patients.json so the care server
// can "scan" the dashboard. Stable identity fields only — no vitals or status.
function patientsJson(): Plugin {
  const payload = () =>
    JSON.stringify(
      {
        source: 'nurse-dashboard',
        generatedAt: new Date().toISOString(),
        patients: SEED_PATIENTS.map((p) => ({
          id: p.id,
          name: p.name,
          delivery: p.delivery,
          postpartumDay: p.postpartumDay,
          language: p.language,
          ...(p.dob ? { dob: p.dob } : {}),
        })),
      },
      null,
      2,
    )

  return {
    name: 'patients-json',
    configureServer(server) {
      server.middlewares.use('/patients.json', (req, res, next) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') return next()
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.setHeader('Access-Control-Allow-Origin', '*')
        res.end(payload())
      })
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'patients.json', source: payload() })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), patientsJson()],
})
