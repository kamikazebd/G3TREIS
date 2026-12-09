
(function () {
  function byId(id) { return document.getElementById(id); }

  function showStatus(message) {
    var el = byId('rateInfo');
    if (el) el.textContent = message;
  }

  function setTab(name) {
    var tabs = document.querySelectorAll('[data-tab]');
    var i;
    for (i = 0; i < tabs.length; i++) {
      tabs[i].className = tabs[i].className.replace(/\bactive\b/g, '').replace(/\s+/g, ' ').replace(/^ | $/g, '');
      if (tabs[i].getAttribute('data-tab') === name) tabs[i].className += ' active';
    }
    byId('panel-usernames').hidden = name !== 'usernames';
    byId('panel-passwords').hidden = name !== 'passwords';
    byId('panel-dns').hidden = name !== 'dns';
    byId('panel-ip').hidden = name !== 'ip';
  }

  var platformData = [
    {name:'GitHub', url:function(u){return 'https://github.com/'+encodeURIComponent(u);}, auto:true, re:/^[A-Za-z0-9-]{1,39}$/},
    {name:'Reddit', url:function(u){return 'https://www.reddit.com/user/'+encodeURIComponent(u)+'/';}, re:/^[A-Za-z0-9_-]{3,20}$/},
    {name:'YouTube', url:function(u){return 'https://www.youtube.com/@'+encodeURIComponent(u);}, re:/^[A-Za-z0-9._-]{3,30}$/},
    {name:'Instagram', url:function(u){return 'https://www.instagram.com/'+encodeURIComponent(u)+'/';}, re:/^[A-Za-z0-9._]{1,30}$/},
    {name:'TikTok', url:function(u){return 'https://www.tiktok.com/@'+encodeURIComponent(u);}, re:/^[A-Za-z0-9._]{2,24}$/},
    {name:'X (Twitter)', url:function(u){return 'https://x.com/'+encodeURIComponent(u);}, re:/^[A-Za-z0-9_]{1,15}$/},
    {name:'Twitch', url:function(u){return 'https://www.twitch.tv/'+encodeURIComponent(u);}, re:/^[A-Za-z0-9_]{4,25}$/},
    {name:'Pinterest', url:function(u){return 'https://www.pinterest.com/'+encodeURIComponent(u)+'/';}, re:/^[A-Za-z0-9_-]{1,30}$/}
  ];

  var records = [];

  function updateStats() {
    byId('total').textContent = records.length;
    var found = 0, pending = 0, i;
    for (i=0;i<records.length;i++) {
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
    var i;
    for (i=0;i<records.length;i++) {
      (function(r) {
        var card=document.createElement('div'); card.className='result';
        var head=document.createElement('div'); head.className='result-head';
        var strong=document.createElement('strong'); strong.textContent=r.platform;
        var badge=document.createElement('span'); badge.className='status'; badge.textContent=r.existence;
        head.appendChild(strong); head.appendChild(badge);
        var desc=document.createElement('p'); desc.textContent=r.detail;
        var actions=document.createElement('div'); actions.className='result-actions';
        var link=document.createElement('a'); link.className='open'; link.href=r.url; link.target='_blank'; link.rel='noopener noreferrer'; link.textContent='Abrir perfil público';
        actions.appendChild(link);
        if (!r.auto) {
          var fields=document.createElement('div'); fields.className='fields';
          var select=document.createElement('select');
          var opts=['Aguardando verificação manual','Conta encontrada','Não localizada manualmente','Indisponível / bloqueada','Não verificado'];
          var j;
          for(j=0;j<opts.length;j++){var op=document.createElement('option');op.value=opts[j];op.textContent=opts[j];select.appendChild(op);}
          select.value=r.existence;
          select.onchange=function(){r.existence=select.value;render();};
          fields.appendChild(select);
          var visibility=document.createElement('select');
          var vis=['Não confirmada','Pública','Privada','Não se aplica'];
          for(j=0;j<vis.length;j++){var ov=document.createElement('option');ov.value=vis[j];ov.textContent=vis[j];visibility.appendChild(ov);}
          visibility.value=r.visibility;
          visibility.onchange=function(){r.visibility=visibility.value;};
          fields.appendChild(visibility); actions.appendChild(fields);
        } else {
          var info=document.createElement('span'); info.className='note'; info.textContent='Consulta pela API pública do GitHub'; actions.appendChild(info);
        }
        card.appendChild(head); card.appendChild(desc); card.appendChild(actions); root.appendChild(card);
      })(records[i]);
    }
    updateStats();
  }

  function searchUsers() {
    var username=byId('username').value.replace(/^@/,'').replace(/^\s+|\s+$/g,'');
    if(!username){window.alert('Digite um username.');return;}
    if(!/^[A-Za-z0-9._-]{1,50}$/.test(username)){window.alert('Use apenas letras, números, ponto, hífen ou underline.');return;}
    var chosen=[], i;
    for(i=0;i<platformData.length;i++){var cb=byId('p'+i);if(cb && cb.checked)chosen.push(platformData[i]);}
    if(!chosen.length){window.alert('Selecione ao menos uma plataforma.');return;}
    records=[];
    for(i=0;i<chosen.length;i++){
      var p=chosen[i], valid=p.re.test(username);
      records.push({platform:p.name,username:username,url:p.url(username),existence:valid?(p.auto?'Consultando API…':'Aguardando verificação manual'):'Formato possivelmente inválido',visibility:'Não confirmada',detail:valid?(p.auto?'Consultando API pública oficial…':'Abra o perfil e registre o resultado da verificação.'):'O username pode não corresponder ao formato aceito.',auto:!!p.auto});
    }
    render();
    var button=byId('search'); button.disabled=true; button.textContent='Consultando…';
    var index=0;
    function next() {
      if(index>=records.length){button.disabled=false;button.textContent='Verificar selecionadas';return;}
      var r=records[index++];
      if(!r.auto || r.existence!=='Consultando API…'){next();return;}
      var xhr=new XMLHttpRequest();
      xhr.open('GET','https://api.github.com/users/'+encodeURIComponent(r.username),true);
      xhr.setRequestHeader('Accept','application/vnd.github+json');
      xhr.onreadystatechange=function(){
        if(xhr.readyState!==4)return;
        if(xhr.status===200){try{var data=JSON.parse(xhr.responseText);r.existence='Conta encontrada';r.visibility='Pública';r.detail='A API pública retornou o perfil '+data.login+'. Isso não confirma identidade.';}catch(e){r.existence='Não verificado';r.detail='Resposta inválida da API.';}}
        else if(xhr.status===404){r.existence='Não localizada pela API';r.detail='A API não retornou esse usuário; isso não garante disponibilidade do nome.';}
        else {r.existence='Indisponível / bloqueada';r.detail='A API respondeu HTTP '+xhr.status+'. Não foi possível confirmar.';}
        render(); next();
      };
      xhr.onerror=function(){r.existence='Indisponível / bloqueada';r.detail='Falha de rede. Use o link para conferir manualmente.';render();next();};
      xhr.send();
    }
    next();
  }

  function exportReport() {
    if(!records.length){window.alert('Gere consultas antes de exportar.');return;}
    var data={product:'G3TREIS Username Checker',version:'1.0',generatedAt:(new Date()).toISOString(),username:byId('username').value,results:records};
    var blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download='g3treis-username-report.json';document.body.appendChild(a);a.click();document.body.removeChild(a);URL.revokeObjectURL(url);
  }

  async function checkPassword() {
    var input = byId('passwordInput');
    var status = byId('passwordStatus');
    var result = byId('passwordResult');
    var button = byId('checkPassword');
    var password = input.value;
    result.innerHTML = '';
    if (!password) { status.textContent = 'Digite uma senha de teste primeiro.'; return; }
    if (!window.crypto || !window.crypto.subtle) {
      status.textContent = 'Este navegador não disponibilizou a função segura de hash. Abra o site por HTTPS e tente novamente.';
      return;
    }
    button.disabled = true;
    button.textContent = 'Verificando…';
    status.textContent = 'Calculando o hash localmente…';
    try {
      var bytes = new TextEncoder().encode(password);
      var digest = await window.crypto.subtle.digest('SHA-1', bytes);
      var hashArray = Array.from(new Uint8Array(digest));
      var hash = hashArray.map(function(b) { return b.toString(16).padStart(2, '0'); }).join('').toUpperCase();
      var prefix = hash.slice(0, 5);
      var suffix = hash.slice(5);
      status.textContent = 'Consultando a base de senhas expostas…';
      var response = await fetch('https://api.pwnedpasswords.com/range/' + prefix, {
        method: 'GET',
        headers: { 'Add-Padding': 'true' },
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer'
      });
      if (!response.ok) throw new Error('A API respondeu HTTP ' + response.status + '.');
      var body = await response.text();
      var lines = body.split(/\r?\n/);
      var count = 0;
      for (var i = 0; i < lines.length; i++) {
        var parts = lines[i].trim().split(':');
        if (parts.length === 2 && parts[0].toUpperCase() === suffix) {
          count = parseInt(parts[1], 10) || 0;
          break;
        }
      }
      var box = document.createElement('div');
      box.className = 'info';
      if (count > 0) {
        box.style.borderColor = '#8b3b3b';
        box.innerHTML = '<b>Senha encontrada na base.</b><br>Esta senha apareceu ' + count.toLocaleString('pt-BR') + ' vez(es) nos registros consultados. Não a utilize; se for uma senha real sua, troque-a nos serviços em que aparece.';
        status.textContent = 'Verificação concluída.';
      } else {
        box.style.borderColor = '#39734d';
        box.innerHTML = '<b>Nenhuma correspondência encontrada.</b><br>A senha não apareceu na base consultada. Isso não prova que ela nunca tenha sido exposta.';
        status.textContent = 'Verificação concluída.';
      }
      result.appendChild(box);
      input.value = '';
    } catch (error) {
      status.textContent = 'Não foi possível concluir a consulta: ' + (error.message || error) + ' Tente novamente mais tarde.';
    } finally {
      button.disabled = false;
      button.textContent = 'Verificar senha';
    }
  }

  function normalizeDomain(raw) {
    var value = raw.trim();
    if (!value) throw new Error('Digite um domínio.');
    if (!/^https?:\/\//i.test(value)) value = 'https://' + value;
    var parsed;
    try { parsed = new URL(value); } catch (e) { throw new Error('Domínio inválido. Confira o endereço digitado.'); }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') throw new Error('Use um domínio web válido.');
    var host = parsed.hostname.toLowerCase().replace(/\.$/, '');
    if (!host || host.length > 253 || host.indexOf('.') < 1 || /^\d+(\.\d+){3}$/.test(host) || host === 'localhost') {
      throw new Error('Informe um nome de domínio, como exemplo.com, e não um IP ou endereço local.');
    }
    var labels = host.split('.');
    for (var i = 0; i < labels.length; i++) {
      if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(labels[i])) throw new Error('O domínio contém um formato inválido.');
    }
    return host;
  }

  function dnsTypeName(type) {
    return ({A:'IPv4 (A)',AAAA:'IPv6 (AAAA)',MX:'E-mail (MX)',NS:'Nameservers (NS)',TXT:'Texto (TXT)',CAA:'Autoridades de certificado (CAA)'})[type] || type;
  }

  function lookupDns() {
    var input = byId('dnsDomain');
    var status = byId('dnsStatus');
    var root = byId('dnsResults');
    var button = byId('lookupDns');
    var domain;
    try { domain = normalizeDomain(input.value); }
    catch (error) { status.textContent = error.message; root.innerHTML = ''; return; }
    button.disabled = true;
    button.textContent = 'Consultando…';
    status.textContent = 'Consultando seis tipos de registro para ' + domain + '…';
    root.innerHTML = '';
    var types = ['A','AAAA','MX','NS','TXT','CAA'];
    var requests = types.map(function(type) {
      var url = 'https://dns.google/resolve?name=' + encodeURIComponent(domain) + '&type=' + type;
      return fetch(url, {method:'GET', headers:{'Accept':'application/dns-json'}, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'})
        .then(function(response) { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
        .then(function(data) { return {type:type, data:data}; })
        .catch(function(error) { return {type:type, error:error}; });
    });
    Promise.all(requests).then(function(items) {
      var total = 0, failed = 0;
      items.forEach(function(item) {
        var card = document.createElement('div'); card.className = 'result';
        var head = document.createElement('div'); head.className = 'result-head';
        var title = document.createElement('strong'); title.textContent = dnsTypeName(item.type);
        var badge = document.createElement('span'); badge.className = 'status';
        var body = document.createElement('div');
        if (item.error) {
          failed++; badge.textContent = 'Falha na consulta'; body.className = 'note'; body.textContent = 'Não foi possível consultar este tipo de registro agora.';
        } else {
          var answers = item.data.Answer || [];
          if (answers.length) {
            badge.textContent = answers.length + ' registro(s)';
            answers.forEach(function(answer) {
              total++;
              var line = document.createElement('p');
              line.textContent = answer.data + '  ·  TTL ' + answer.TTL + 's';
              body.appendChild(line);
            });
          } else {
            badge.textContent = item.data.Status === 3 ? 'Domínio sem resposta (NXDOMAIN)' : 'Sem registros encontrados';
            body.className = 'note';
            body.textContent = item.data.Status === 3 ? 'O resolvedor informou que o nome não existe no DNS.' : 'Não foram retornados registros deste tipo.';
          }
        }
        head.appendChild(title); head.appendChild(badge); card.appendChild(head); card.appendChild(body); root.appendChild(card);
      });
      status.textContent = 'Consulta concluída para ' + domain + '. ' + total + ' registro(s) retornado(s).' + (failed ? ' Falhas em ' + failed + ' tipo(s); tente novamente.' : '');
    }).finally(function() { button.disabled = false; button.textContent = 'Consultar DNS'; });
  }

  function isPublicIPv4(value) {
    if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) return false;
    var octets = value.split('.').map(function(part) { return Number(part); });
    if (octets.some(function(n) { return n < 0 || n > 255; })) return false;
    var a=octets[0], b=octets[1];
    if (a===0 || a===10 || a===127 || a>=224) return false;
    if (a===100 && b>=64 && b<=127) return false;
    if (a===169 && b===254) return false;
    if (a===172 && b>=16 && b<=31) return false;
    if (a===192 && b===168) return false;
    if (a===192 && b===0) return false;
    if (a===198 && (b===18 || b===19 || b===51)) return false;
    if (a===203 && b===0) return false;
    return true;
  }

  function addIpField(root, label, value) {
    if (value === null || value === undefined || value === '') return;
    var row=document.createElement('div'); row.className='result';
    var title=document.createElement('strong'); title.textContent=label;
    var text=document.createElement('p'); text.textContent=String(value);
    row.appendChild(title); row.appendChild(text); root.appendChild(row);
  }

  async function lookupIp() {
    var input=byId('ipAddress'), status=byId('ipStatus'), root=byId('ipResults'), button=byId('lookupIp');
    var ip=input.value.trim();
    if (ip && !isPublicIPv4(ip)) {
      status.textContent='Digite um IPv4 público válido, como 1.1.1.1. IPs privados ou reservados não são aceitos.';
      root.innerHTML='';
      return;
    }
    button.disabled=true;
    button.textContent='Consultando…';
    root.innerHTML='';
    status.textContent=ip ? 'Consultando informações públicas de rede para '+ip+'…' : 'Consultando o IP público desta conexão…';
    try {
      var endpoint='https://ipwho.is/'+(ip ? encodeURIComponent(ip) : '');
      var response=await fetch(endpoint,{method:'GET',headers:{'Accept':'application/json'},cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
      if(!response.ok) throw new Error('O serviço respondeu HTTP '+response.status+'.');
      var data=await response.json();
      if(data.success===false) throw new Error(data.message || 'O serviço não conseguiu consultar esse endereço.');
      addIpField(root,'Endereço IP',data.ip);
      addIpField(root,'Versão',data.type);
      addIpField(root,'País',data.country);
      addIpField(root,'Região / estado',data.region);
      addIpField(root,'Cidade aproximada',data.city);
      addIpField(root,'Continente',data.continent);
      addIpField(root,'Provedor (ISP)',data.connection && data.connection.isp);
      addIpField(root,'Organização',data.connection && data.connection.org);
      addIpField(root,'ASN',data.connection && data.connection.asn);
      addIpField(root,'Fuso horário',data.timezone && data.timezone.id);
      if(data.latitude!==undefined && data.longitude!==undefined) addIpField(root,'Coordenadas aproximadas',data.latitude+', '+data.longitude);
      status.textContent='Consulta concluída. Os dados de localização são aproximados e podem representar o ponto de saída do provedor.';
    } catch(error) {
      status.textContent='Não foi possível concluir a consulta: '+(error.message || error)+' Tente novamente mais tarde.';
    } finally {
      button.disabled=false;
      button.textContent='Consultar IP';
    }
  }

  try {
    byId('search').onclick=searchUsers;
    byId('reset').onclick=function(){byId('username').value='';records=[];render();};
    byId('export').onclick=exportReport;
    byId('checkPassword').onclick=checkPassword;
    byId('lookupDns').onclick=lookupDns;
    byId('lookupIp').onclick=lookupIp;
    byId('clearIp').onclick=function(){byId('ipAddress').value='';byId('ipResults').innerHTML='';byId('ipStatus').textContent='A consulta mostra dados de rede aproximados, não um endereço residencial.';};
    byId('ipAddress').onkeydown=function(e){e=e||window.event;if(e.key==='Enter'||e.keyCode===13)lookupIp();};
    byId('clearDns').onclick=function(){byId('dnsDomain').value='';byId('dnsResults').innerHTML='';byId('dnsStatus').textContent='Digite um domínio para consultar os registros públicos.';};
    byId('dnsDomain').onkeydown=function(e){e=e||window.event;if(e.key==='Enter'||e.keyCode===13)lookupDns();};
    byId('clearPassword').onclick=function(){byId('passwordInput').value='';byId('passwordResult').innerHTML='';byId('passwordStatus').textContent='Campo limpo. Digite uma senha de teste para verificar.';};
    byId('passwordInput').onkeydown=function(e){e=e||window.event;if(e.key==='Enter'||e.keyCode===13)checkPassword();};
    var tabButtons=document.querySelectorAll('[data-tab]'),i;
    for(i=0;i<tabButtons.length;i++){
      (function(btn){btn.onclick=function(){setTab(btn.getAttribute('data-tab'));};})(tabButtons[i]);
    }
    render();
    showStatus('JavaScript ativo · G3TREIS OSINT V1.0 inicializado.');
  } catch(error) {
    showStatus('Falha ao iniciar controles: '+(error.message||error));
  }
})();
