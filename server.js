const express = require('express')
const cors = require('cors')
const { execSync } = require('child_process')
const fs = require('fs')
const path = require('path')
const { v4: uuidv4 } = require('uuid')

const app = express()
app.use(cors())
app.use(express.text({ limit: '5mb', type: 'text/plain' }))
app.use(express.json({ limit: '5mb' }))

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', engine: 'tectonic' })
})

// Compile endpoint
app.post('/compile', async (req, res) => {
  const jobId = uuidv4()
  const workDir = `/tmp/tex-${jobId}`

  try {
    fs.mkdirSync(workDir, { recursive: true })

    // Write .tex source
    const source = req.body.source || req.body
    fs.writeFileSync(path.join(workDir, 'document.tex'), source)

    // Run Tectonic
    execSync(
      `tectonic -X compile document.tex --outdir ${workDir}`,
      {
        cwd: workDir,
        timeout: 60000,
        stdio: 'pipe'
      }
    )

    const pdfPath = path.join(workDir, 'document.pdf')

    if (fs.existsSync(pdfPath)) {
      const pdf = fs.readFileSync(pdfPath)
      res.set('Content-Type', 'application/pdf')
      res.send(pdf)
    } else {
      res.status(422).json({ error: 'PDF not produced' })
    }

  } catch (err) {
    // Return compile log on error
    const log = err.stderr?.toString() || err.message || 'Unknown error'
    res.status(422).json({
      error: 'Compilation failed',
      log: log.slice(0, 2000)
    })
  } finally {
    // Cleanup
    try { fs.rmSync(workDir, { recursive: true }) } catch (_) {}
  }
})

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`ScholarFlow compiler running on port ${PORT}`)
})
