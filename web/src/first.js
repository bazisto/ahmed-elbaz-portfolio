// Runs before the first paint, so nobody sees the wrong language, layout or curtain.
(function (d, w) {
  var r = d.documentElement
  function is(q) { return w.matchMedia(q).matches }
  function read(box, key) { try { return w[box].getItem(key) } catch (e) { return null } }
  function drop(key) { try { w.sessionStorage.removeItem(key) } catch (e) {} }

  // The old one-page site used anchors. Each one still leads to its work.
  if (r.hasAttribute('data-root')) {
    var old = JSON.parse(r.getAttribute('data-root'))
    var saved = read('localStorage', 'portfolio-lang'), key = w.location.hash.slice(1)
    var lang = saved === 'ar' || saved === 'en' ? saved : /^ar/i.test(w.navigator.language || '') ? 'ar' : 'en'
    if (old.hasOwnProperty(key) || lang === 'ar') { w.location.replace(lang + '/' + (old[key] || '')); return }
  }

  r.className = 'js'
  if (!is('(prefers-reduced-motion: reduce)')) {
    r.classList.add('motion')
    if (is('(min-width: 900px) and (min-height: 540px) and (min-aspect-ratio: 5/4)') || is('(max-aspect-ratio: 1/1) and (min-height: 540px) and (min-width: 310px)')) r.classList.add('moves')
    var enter = read('sessionStorage', 'baz.enter')
    if (enter) r.setAttribute('data-enter', enter)
  }
  drop('baz.enter')

  // Shared picture between a card and its project, in both directions.
  function near(list) {
    for (var i = 0; i < list.length; i++) { var b = list[i].getBoundingClientRect(); if (b.bottom > 40 && b.top < w.innerHeight - 40) return list[i] }
  }
  function partner(id) {
    var main = d.querySelector('main')
    if (!main || !id) return null
    if (main.dataset.id === id) return main.querySelector('[data-hero]')
    var card = near(main.querySelectorAll('[data-work="' + id + '"]'))
    return card && (card.querySelector('.face') || card.querySelector('img'))
  }
  w.addEventListener('pageswap', function (e) {
    if (!e.viewTransition) return
    if (w.bazCurtain) { e.viewTransition.skipTransition(); return }
    var main = d.querySelector('main'), id = read('sessionStorage', 'baz.work'), el = w.bazCard || partner(main && main.dataset.id || id)
    if (el) { el.style.viewTransitionName = 'work'; e.viewTransition.finished.then(function () { el.style.viewTransitionName = '' }) }
  })
  w.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return
    if (r.hasAttribute('data-enter')) { e.viewTransition.skipTransition(); return }
    var el = partner(read('sessionStorage', 'baz.work'))
    if (el) { el.style.viewTransitionName = 'work'; e.viewTransition.finished.then(function () { el.style.viewTransitionName = '' }) }
  })
})(document, window)
