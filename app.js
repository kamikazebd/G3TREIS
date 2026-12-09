
(function () {
  function byId(id) { return document.getElementById(id); }

  function showStatus(message) {
    var el = byId('rateInfo');
    if (el) el.textContent = message;
  }

  function setTab(name) {
    var tabs = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].className = tabs[i].className.replace(/\bactive\b/g, '').replace(/\s+/g, ' ').trim();
      if (tabs[i].getAttribute('data-tab') === name) tabs[i].className += ' active';
    }
    byId('panel-usernames').hidden = name !== 'usernames';
    byId('panel-names').hidden = name !== 'names';
  }

  var platformData = [
    {name:'GitHub',url:function(u){return 'https://github.com/'+encodeURIComponent(u);},auto:true,re:/^[A-Za-z0-9-]{1,39}$/},
    {name:'Reddit',url:function(u){return 'https://www.reddit.com/user/'+encodeURIComponent(u)+'/';},re:/^[A-Za-z0-9_-]{3,20}$/},
    {name:'YouTube',url:function(u){return 'https://www.youtube.com/@'+encodeURIComponent(u);},re:/^[A-Za-z0-9._-]{3,30}$/},
    {name:'Instagram',url:function(u){return 'https://www.instagram.com/'+encodeURIComponent(u)+'/';},re:/^[A-Za-z0-9._]{1,30}$/},
    {name:'TikTok',url:function(u){return 'https://www.tiktok.com/@'+encodeURIComponent(u);},re:/^[A-Za-z0-9._]{2,24}$/},
    {name:'X (Twitter)',url:function(u){return 'https://x.com/'+encodeURIComponent(u);},re:/^[A-Za-z0-9_]{1,15}$/},
    {name:'Twitch',url:function(u){return 'https://www.twitch.tv/'+encodeURIComponent(u);},re:/^[A-Za-z0-9_]{4,25}$/},
    {name:'Pinterest',url:function(u){return 'https://www.pinterest.com/'+encodeURIComponent(u)+'/';},re:/^[A-Za-z0-9_-]{1,30}$/}
  ];

  var records = [];

  function updateStats() {
    byId('total').textContent = records.length;
    var found = 0, pending = 0;
    for (var i = 0; i < records.length; i++) {
      if (records[i].existence === 'Conta encontrada') found++;
      if (records[i].existence.indexOf('Aguardando') === 0 || records[i].existence === 'Não verificado') pending++;
    }
    byId('found').textContent = found;
    byId('pending').textContent = pending;
  }

  function render() {
    var root = byId('results');
    root.innerHTML = '';
    if (!records.length) {
      root.className = 'empty';
      root.textContent = 'Insira um username e inicie a verificação.';
      updateStats();
      return;
    }
    root.className = '';
    for (var i = 0; i < records.length; i++) {
      (function(r) {
        var card = document.createElement('div');
        card.className = 'result';
        var head = document.createElement('div');
        head.className = 'result-head';
        var strong = document.createElement('strong');
        strong.textContent = r.platform;
        var badge = document.createElement('span');
        badge.className = 'status';
        badge.textContent = r.existence;
        head.appendChild(strong);
        head.appendChild(badge);
        var desc = document.createElement('p');
        desc.textContent = r.detail;
        var actions = document.createElement('div');
        actions.className = 'result-actions';
        var link = document.createElement('a');
        link.className = 'open';
        link.href = r.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = 'Abrir perfil público';
        actions.appendChild(link);

        if (!r.auto) {
          var fields = document.createElement('div');
          fields.className = 'fields';
          var select = document.createElement('select');
          var opts = ['Aguardando verificação manual','Conta encontrada','Não localizada manualmente','Indisponível / bloqueada','Não verificado'];
          for (var j = 0; j < opts.length; j++) {
            var op = document.createElement('option');
            op.value = opts[j];
            op.textContent = opts[j];
            select.appendChild(op);
          }
          select.value = r.existence;
          select.onchange = function() { r.existence = select.value; render(); };
          fields.appendChild(select);

          var visibility = document.createElement('select');
          var vis = ['Não confirmada','Pública','Privada','Não se aplica'];
          for (var k = 0; k < vis.length; k++) {
            var ov = document.createElement('option');
            ov.value = vis[k];
            ov.textContent = vis[k];
            visibility.appendChild(ov);
          }
          visibility.value = r.visibility;
          visibility.onchange = function() { r.visibility = visibility.value; };
          fields.appendChild(visibility);
          actions.appendChild(fields);
        } else {
          var info = document.createElement('span');
          info.className = 'note';
          info.textContent = 'Consulta pela API pública do GitHub';
          actions.appendChild(info);
        }

        card.appendChild(head);
        card.appendChild(desc);
        card.appendChild(actions);
        root.appendChild(card);
      })(records[i]);
    }
    updateStats();
  }

  function searchUsers() {
    var username = byId('username').value.replace(/^@/,'').trim();
    if (!username) { window.alert('Digite um username.'); return; }
    if (!/^[A-Za-z0-9._-]{1,50}$/.test(username)) {
      window.alert('Use apenas letras, números, ponto, hífen ou underline.');
      return;
    }

    var chosen = [];
    for (var i = 0; i < platformData.length; i++) {
      var cb = byId('p' + i);
      if (cb && cb.checked) chosen.push(platformData[i]);
    }
    if (!chosen.length) { window.alert('Selecione ao menos uma plataforma.'); return; }

    records = [];
    for (var j = 0; j < chosen.length; j++) {
      var p = chosen[j], valid = p.re.test(username);
      records.push({
        platform:p.name, username:username, url:p.url(username),
        existence:valid ? (p.auto ? 'Consultando API…' : 'Aguardando verificação manual') : 'Formato possivelmente inválido',
        visibility:'Não confirmada',
        detail:valid ? (p.auto ? 'Consultando API pública oficial…' : 'Abra o perfil e registre o resultado da verificação.') : 'O username pode não corresponder ao formato aceito.',
        auto:!!p.auto
      });
    }

    render();
    var button = byId('search');
    button.disabled = true;
    button.textContent = 'Consultando…';
    var index = 0;

    function next() {
      if (index >= records.length) {
        button.disabled = false;
        button.textContent = 'Verificar selecionadas';
        return;
      }
      var r = records[index++];
      if (!r.auto || r.existence !== 'Consultando API…') { next(); return; }

      var xhr = new XMLHttpRequest();
      xhr.open('GET','https://api.github.com/users/'+encodeURIComponent(r.username),true);
      xhr.setRequestHeader('Accept','application/vnd.github+json');
      xhr.onreadystatechange = function() {
        if (xhr.readyState !== 4) return;
        if (xhr.status === 200) {
          try {
            var data = JSON.parse(xhr.responseText);
            r.existence = 'Conta encontrada';
            r.visibility = 'Pública';
            r.detail = 'A API pública retornou o perfil ' + data.login + '. Isso não confirma identidade.';
          } catch(e) {
            r.existence = 'Não verificado';
            r.detail = 'Resposta inválida da API.';
          }
        } else if (xhr.status === 404) {
          r.existence = 'Não localizada pela API';
          r.detail = 'A API não retornou esse usuário; isso não garante disponibilidade do nome.';
        } else {
          r.existence = 'Indisponível / bloqueada';
          r.detail = 'A API respondeu HTTP ' + xhr.status + '. Não foi possível confirmar.';
        }
        render();
        next();
      };
      xhr.onerror = function() {
        r.existence = 'Indisponível / bloqueada';
        r.detail = 'Falha de rede. Use o link para conferir manualmente.';
        render();
        next();
      };
      xhr.send();
    }
    next();
  }

  function exportReport() {
    if (!records.length) { window.alert('Gere consultas antes de exportar.'); return; }
    var data = {
      product:'G3TREIS Username Checker',
      version:'0.7.4',
      generatedAt:(new Date()).toISOString(),
      username:byId('username').value,
      results:records
    };
    var blob = new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'g3treis-username-report.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function saveApi() {
    var value = byId('searchApiUrl').value.trim().replace(/\/$/,'');
    if (!value) { window.alert('Cole o endereço HTTPS do backend.'); return; }
    if (value.indexOf('https://') !== 0) { window.alert('Informe um endereço HTTPS válido.'); return; }
    try { localStorage.setItem('g3treis_search_api_url',value); } catch(e) {}
    byId('searchApiUrl').value = value;
    byId('nameStatus').textContent = 'Endereço do backend salvo neste navegador.';
  }

  function renderNameResults(items) {
    var root = byId('nameResults');
    root.innerHTML = '';
    if (!items.length) { root.textContent = 'Nenhum resultado retornado.'; return; }
    for (var i = 0; i < items.length; i++) {
      var item = items[i], card = document.createElement('article');
      card.className = 'name-result';
      var title = document.createElement('h3');
      title.textContent = item.title || 'Resultado sem título';
      var url = document.createElement('div');
      url.className = 'url';
      url.textContent = item.displayUrl || item.url || '';
      var snippet = document.createElement('div');
      snippet.className = 'snippet';
      snippet.textContent = item.description || 'Sem descrição disponível.';
      var a = document.createElement('a');
      a.href = item.url || '#';
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'Abrir página original';
      card.appendChild(title);
      card.appendChild(url);
      card.appendChild(snippet);
      card.appendChild(a);
      root.appendChild(card);
    }
  }

  function runNameSearch() {
    var name = byId('searchName').value.trim();
    if (name.length < 2) { byId('nameStatus').textContent = 'Digite pelo menos 2 caracteres.'; return; }
    var api = byId('searchApiUrl').value.trim();
    try { if (!api) api = localStorage.getItem('g3treis_search_api_url') || ''; } catch(e) {}
    api = api.replace(/\/$/,'');
    if (!api) { byId('nameStatus').textContent = 'Configure o endereço do backend primeiro.'; return; }
    if (api.indexOf('https://') !== 0) { byId('nameStatus').textContent = 'Use um endereço HTTPS válido.'; return; }

    var query = byId('exactPhrase').checked ? '"' + name + '"' : name;
    var button = byId('runNameSearch');
    button.disabled = true;
    button.textContent = 'Pesquisando…';
    byId('nameStatus').textContent = 'Consultando a pesquisa pública…';

    var xhr = new XMLHttpRequest();
    xhr.open('GET',api+'/api/search?q='+encodeURIComponent(query),true);
    xhr.setRequestHeader('Accept','application/json');
    xhr.onreadystatechange = function() {
      if (xhr.readyState !== 4) return;
      button.disabled = false;
      button.textContent = 'Pesquisar';
      try {
        var data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status < 200 || xhr.status >= 300) throw new Error(data.error || 'HTTP ' + xhr.status);
        var items = data.results || [];
        renderNameResults(items);
        byId('nameStatus').textContent = items.length + ' resultado(s) retornado(s) para: ' + name;
      } catch(e) {
        byId('nameStatus').textContent = 'Não foi possível pesquisar: ' + e.message;
      }
    };
    xhr.onerror = function() {
      button.disabled = false;
      button.textContent = 'Pesquisar';
      byId('nameStatus').textContent = 'Falha de conexão com o backend.';
    };
    xhr.send();
  }

  try {
    byId('search').onclick = searchUsers;
    byId('reset').onclick = function() {
      byId('username').value = '';
      records = [];
      render();
    };
    byId('export').onclick = exportReport;
    byId('saveSearchApi').onclick = saveApi;
    byId('runNameSearch').onclick = runNameSearch;
    byId('searchName').onkeydown = function(e) {
      e = e || window.event;
      if (e.key === 'Enter' || e.keyCode === 13) runNameSearch();
    };

    var tabButtons = document.querySelectorAll('[data-tab]');
    for (var i = 0; i < tabButtons.length; i++) {
      (function(btn) {
        btn.onclick = function() { setTab(btn.getAttribute('data-tab')); };
      })(tabButtons[i]);
    }

    try {
      var saved = localStorage.getItem('g3treis_search_api_url') || '';
      byId('searchApiUrl').value = saved;
      if (saved) byId('nameStatus').textContent = 'Backend configurado neste navegador.';
    } catch(e) {}

    render();
    showStatus('JavaScript ativo · controles inicializados.');
  } catch(error) {
    showStatus('Falha ao iniciar controles: ' + (error.message || error));
  }
})();
