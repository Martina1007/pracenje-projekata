// Rute klijentske aplikacije
const routes = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      { path: '', component: () => import('@/pages/IndexPage.vue') },
      // Popis projekata vide i gosti (osnovne informacije), a uređivanje traži prijavu
      { path: 'projekti', component: () => import('@/pages/ProjektiPage.vue') },
      // Aktivnosti projekta (master-detail) - samo prijavljeni (vlasnik ili admin)
      {
        path: 'projekti/:id/aktivnosti',
        component: () => import('@/pages/AktivnostiPage.vue'),
        meta: { trebaPrijava: true },
      },
      // Ispis / PDF izvještaj projekta - samo prijavljeni (vlasnik ili admin)
      {
        path: 'projekti/:id/ispis',
        component: () => import('@/pages/ProjektIspisPage.vue'),
        meta: { trebaPrijava: true },
      },
      // Svi zadaci i rokovi - samo prijavljeni
      {
        path: 'zadaci',
        component: () => import('@/pages/ZadaciPage.vue'),
        meta: { trebaPrijava: true },
      },
      // Prijava i registracija
      { path: 'prijava', component: () => import('@/pages/PrijavaPage.vue') },
      { path: 'registracija', component: () => import('@/pages/RegistracijaPage.vue') },
      // Katalozi / šifrarnici - traže prijavu (Tip projekta mijenja samo admin)
      {
        path: 'katalozi/tip-projekta',
        component: () => import('@/pages/Katalozi/TipProjektaPage.vue'),
        meta: { trebaPrijava: true },
      },
      {
        path: 'katalozi/oznake',
        component: () => import('@/pages/Katalozi/OznakePage.vue'),
        meta: { trebaPrijava: true },
      },
      {
        path: 'katalozi/partneri',
        component: () => import('@/pages/Katalozi/PartneriPage.vue'),
        meta: { trebaPrijava: true },
      },
      // Postavke i O aplikaciji dostupni su svima
      { path: 'postavke', component: () => import('@/pages/PostavkePage.vue') },
      { path: 'o-aplikaciji', component: () => import('@/pages/OAplikacijiPage.vue') },
    ],
  },

  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue'),
  },
]

export default routes
