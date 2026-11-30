/* Adds a show/hide eye button to password fields that do not already have one. */
(function () {
  var OPEN = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var SHUT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.9 10.9 0 0 1 12 19c-6.4 0-10-7-10-7a18.4 18.4 0 0 1 5.1-5.9M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2M1 1l22 22"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  function add(input) {
    if (input.dataset.eye) return;
    var host = input.parentElement;
    if (!host || host.querySelector('button')) { input.dataset.eye = 'skip'; return; }
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    input.dataset.eye = '1';
    input.style.paddingRight = '46px';
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show password');
    b.innerHTML = OPEN;
    b.style.cssText = 'position:absolute;right:10px;top:' + (input.offsetTop + input.offsetHeight / 2) + 'px;transform:translateY(-50%);width:32px;height:32px;display:flex;align-items:center;justify-content:center;background:transparent;border:0;border-radius:8px;color:#8a8478;cursor:pointer;padding:0;box-shadow:none';
    b.addEventListener('click', function () {
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.innerHTML = show ? SHUT : OPEN;
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });
    input.insertAdjacentElement('afterend', b);
  }
  function scan() { var l = document.querySelectorAll('input[type="password"]'); for (var i = 0; i < l.length; i++) add(l[i]); }
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  scan();
})();
