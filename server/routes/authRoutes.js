// Rute za registraciju i prijavu: /api/auth
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const User = require('../models/userModel')
const { provjeriToken } = require('../middleware/auth')

const router = express.Router()

// POST /api/auth/registracija   { username, email, password }
router.post('/registracija', async (req, res) => {
  const username = (req.body.username || '').trim()
  const email = (req.body.email || '').trim()
  const password = req.body.password || ''

  if (!username || !email || !password) {
    return res.status(400).json({ greska: 'auth.greske.obavezno' })
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ greska: 'auth.greske.email' })
  }
  if (password.length < 6) {
    return res.status(400).json({ greska: 'auth.greske.kratkaLozinka' })
  }

  try {
    if (await User.postoji(username, email)) {
      return res.status(409).json({ greska: 'auth.greske.zauzeto' })
    }

    const hash = await bcrypt.hash(password, 10)
    const id = await User.dodaj(username, email, hash)
    res.status(201).json({ id })
  } catch (err) {
    console.error(err)
    res.status(500).json({ greska: 'greske.server' })
  }
})

// POST /api/auth/prijava   { username, password }  (username može biti i e-mail)
router.post('/prijava', async (req, res) => {
  const username = (req.body.username || '').trim()
  const password = req.body.password || ''

  if (!username || !password) {
    return res.status(400).json({ greska: 'auth.greske.obavezno' })
  }

  try {
    const user = await User.dohvatiZaPrijavu(username)

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ greska: 'auth.greske.neispravniPodaci' })
    }
    if (user.blokiran) {
      return res.status(403).json({ greska: 'auth.greske.blokiran' })
    }

    const podaci = { id: user.id, username: user.username, uloga: user.uloga }
    const token = jwt.sign(podaci, process.env.JWT_SECRET, { expiresIn: '8h' })

    res.json({ token, user: podaci })
  } catch (err) {
    console.error(err)
    res.status(500).json({ greska: 'greske.server' })
  }
})

// GET /api/auth/ja - podaci o prijavljenom korisniku
router.get('/ja', provjeriToken, async (req, res) => {
  try {
    const user = await User.dohvatiPoId(req.user.id)
    if (!user) {
      return res.status(401).json({ greska: 'auth.greske.nijePrijavljen' })
    }
    if (user.blokiran) {
      return res.status(403).json({ greska: 'auth.greske.blokiran' })
    }
    res.json({ id: user.id, username: user.username, email: user.email, uloga: user.uloga })
  } catch (err) {
    console.error(err)
    res.status(500).json({ greska: 'greske.server' })
  }
})

module.exports = router
