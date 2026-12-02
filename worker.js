const KEY = "maintenance_enabled";

const HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store"
};

const maintenancePage = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maintenance | Jacob Dzns</title>
<style>
body {
  margin:0;
  min-height:100vh;
  display:grid;
  place-items:center;
  background:#080c17;
  color:white;
  font-family:Arial,sans-serif;
  text-align:center
}
main{padding:30px;max-width:550px}
h1{font-size:clamp(28px,6vw,46px)}
p{color:#a0acc0;line-height:1.7}
.brand{color:#ff7d86;font-weight:bold}
</style>
</head>
<body>
<main>
<div class="brand">JACOB DZNS</div>
<h1>We're updating our portfolio.</h1>
<p>We're making some improvements to give you
a better experience. Please check back soon.</p>
</main>
</body>
</html>`;

const controlPage = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maintenance Control | Jacob Dzns</title>
<style>
body {
  background:#080c17;
  color:white;
  font:16px Arial,sans-serif;
  padding:35px 20px
}
main{max-width:450px;margin:50px auto}
input,button{
  box-sizing:border-box;
  padding:15px;
  border-radius:10px;
  font-size:16px
}
input{
  width:100%;
  background:#172138;
  color:white;
  border:1px solid #394761;
  margin:15px 0
}
button{border:0;margin:5px;cursor:pointer}
.on{background:#ff7d86;color:#080c17}
.off{background:#263247;color:white}
p{color:#a0acc0}
</style>
</head>
<body>
<main>
<h1>Maintenance Control</h1>
<p>Jacob Dzns — Website Management</p>
<label for="token">Private control token</label>
<input id="token" type="password"
 autocomplete="off" placeholder="Enter your private token">
<div>
<button class="on" onclick="changeMode(true)">Turn ON</button>
<button class="off" onclick="changeMode(false)">Turn OFF</button>
</div>
<p id="result" role="status"></p>
</main>
<script>
async function changeMode(enabled) {
  const token = document.getElementById('token').value;
  const result = document.getElementById('result');

  if (!token) {
    result.textContent = 'Enter your token first.';
    return;
  }

  result.textContent = 'Updating...';

  try {
    const r = await fetch('/api/maintenance', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({enabled})
    });

    const data = await r.json();

    result.textContent = r.ok
      ? (data.enabled
          ? 'Maintenance is ON'
          : 'Maintenance is OFF')
      : (data.error || 'Request failed');
  } catch {
    result.textContent = 'Connection failed.';
  }
}
</script>
</body>
</html>`;

const json = (payload, status = 200) =>
  Response.json(payload, {
    status,
    headers: {"Cache-Control": "no-store"}
  });

const clean = (v, max = 150) =>
  String(v ?? "")
    .trim()
    .slice(0, max)
    .replace(/[\u0000-\u001f\u007f]/g, "");

const safe = (v, max = 150) =>
  clean(v, max)
    .replace(/@/g, "@\u200b")
    .replace(/`/g, "'");

const mailText = (title, entries) =>
  `${title}\n\n` +
  entries.map(([key, value]) =>
    key + ': ' + value
  ).join('\n\n') +
  '\n\nSent via jacob-dzns.com';

async function sendEmail(env, subject, content) {
  if (!env.RESEND_API_KEY || !env.NOTIFICATION_EMAIL) {
    return {skipped: true};
  }

  const response = await fetch(
    'https://api.resend.com/emails',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + env.RESEND_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM ||
          'Jacob Dzns <support@jacob-dzns.com>',
        to: [env.NOTIFICATION_EMAIL],
        subject,
        text: content
      })
    }
  );

  if (!response.ok) {
    console.error('Email failed', response.status);
    return {ok: false};
  }

  return {ok: true};
}

async function sendDiscord(url, payload) {
  if (!url) return {skipped: true};

  const response = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    console.error('Discord failed', response.status);
    return {ok: false};
  }

  return {ok: true};
}

async function readBody(request) {
  if (Number(request.headers.get('content-length') || 0) > 8000) {
    throw new Error('Too large');
  }

  const body = await request.text();
  if (body.length > 8000) throw new Error('Too large');

  const type = request.headers.get('content-type') || '';

  if (type.includes('application/json')) {
    return JSON.parse(body);
  }

  if (type.includes('application/x-www-form-urlencoded')) {
    return Object.fromEntries(new URLSearchParams(body));
  }

  throw new Error('Unsupported content type');
}

async function handleContact(request, env) {
  let data;

  try {
    data = await readBody(request);
  } catch {
    return json({ok:false,error:'Invalid request'},400);
  }

  if (typeof data !== 'object' || !data) {
    return json({ok:false,error:'Invalid request'},400);
  }

  if (data.website) return json({ok:true});

  const category = clean(data.category,20);
  const sender = safe(data.sender,90);
  const reply = safe(data.reply,150);
  const subject = safe(data.subject,110);
  const message = safe(data.message,1800);

  if (
    !['order','support'].includes(category) ||
    !sender || !reply || !subject || !message
  ) {
    return json({
      ok:false,
      error:'Complete all required fields'
    },400);
  }

  if (!env.CONTACT_DISCORD_WEBHOOK_URL) {
    return json({
      ok:false,
      error:'Contact notifications are not configured'
    },503);
  }

  const title = category === 'order'
    ? 'New Project Enquiry'
    : 'New Support Request';

  const fields = [
    ['Submitted by',sender],
    ['Reply via',reply],
    ['Subject',subject],
    ['Message',message]
  ];

  const notice = {
    allowed_mentions:{parse:[]},
    embeds:[{
      title,
      color:16743814,
      fields:fields.map(([name,value])=>({
        name,value,inline:false
      })),
      footer:{text:'Jacob Dzns • Contact'},
      timestamp:new Date().toISOString()
    }]
  };

  const [discord,email] = await Promise.all([
    sendDiscord(env.CONTACT_DISCORD_WEBHOOK_URL,notice),
    sendEmail(
      env,
      title + ' — Jacob Dzns',
      mailText(title,fields)
    )
  ]);

  if (!discord.ok) {
    return json({
      ok:false,
      error:'Could not deliver your enquiry. Please try again.'
    },502);
  }

  return json({ok:true,emailSent:email.ok === true});
}

async function handleRating(request,env) {
  let data;

  try {
    data = await readBody(request);
  } catch {
    return json({ok:false,error:'Invalid request'},400);
  }

  if (typeof data !== 'object' || !data) {
    return json({ok:false,error:'Invalid request'},400);
  }

  if (data['website-check']) return json({ok:true});

  const rating = Number(data.rating);
  const username = safe(data.discord_username,100);
  const feedback = safe(data.feedback,700) ||
    'No written feedback provided.';

  if (
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    !username
  ) {
    return json({
      ok:false,
      error:'Rating and Discord username are required'
    },400);
  }

  if (!env.DISCORD_WEBHOOK_URL) {
    return json({
      ok:false,
      error:'Rating notifications are not configured'
    },503);
  }

  const stars = '★'.repeat(rating) +
    '☆'.repeat(5-rating);

  const mention = '1336235437856919616';

  const notice = {
    content:`<@${mention}>`,
    allowed_mentions:{users:[mention]},
    embeds:[{
      title:'New Portfolio Review',
      description:
        'A new review has been submitted through the Jacob Dzns portfolio website.',
      color:5793266,
      fields:[
        {
          name:'DISCORD USERNAME',
          value:username,
          inline:false
        },
        {
          name:'OVERALL RATING',
          value:`${stars}  ${rating}/5`,
          inline:false
        },
        {
          name:'REVIEW FEEDBACK',
          value:feedback,
          inline:false
        }
      ],
      footer:{text:'Jacob Dzns • Portfolio Reviews'},
      timestamp:new Date().toISOString()
    }]
  };

  const [discord,email] = await Promise.all([
    sendDiscord(env.DISCORD_WEBHOOK_URL,notice),
    sendEmail(
      env,
      'New Portfolio Rating — Jacob Dzns',
      mailText('New portfolio rating',[
        ['Discord username',username],
        ['Rating',`${rating}/5`],
        ['Feedback',feedback]
      ])
    )
  ]);

  if (!discord.ok) {
    return json({
      ok:false,
      error:'Could not send your rating. Please try again.'
    },502);
  }

  return json({ok:true,emailSent:email.ok === true});
}

export default {
  async fetch(request,env) {
    const path = new URL(request.url).pathname;

    if (path === '/api/maintenance') {
      if (request.method !== 'POST') {
        return new Response('Method not allowed',{
          status:405,
          headers:{Allow:'POST'}
        });
      }

      const auth = request.headers.get('Authorization');

      if (
        !env.MAINTENANCE_TOKEN ||
        auth !== 'Bearer ' + env.MAINTENANCE_TOKEN
      ) {
        return json({error:'Unauthorized'},401);
      }

      if (!env.MAINTENANCE_KV) {
        return json({error:'Storage not configured'},503);
      }

      let data;

      try {
        data = await request.json();
      } catch {
        return json({error:'Invalid JSON'},400);
      }

      if (typeof data.enabled !== 'boolean') {
        return json({
          error:'enabled must be true or false'
        },400);
      }

      await env.MAINTENANCE_KV.put(
        KEY,
        data.enabled ? 'true' : 'false'
      );

      return json({
        success:true,
        enabled:data.enabled
      });
    }

    if (
      path === '/maintenance-control' ||
      path === '/maintenance-control.html'
    ) {
      return new Response(controlPage,{headers:HEADERS});
    }

    if (
      path === '/api/contact' ||
      path === '/api/rating'
    ) {
      if (request.method !== 'POST') {
        return json({
          ok:false,
          error:'Method not allowed'
        },405);
      }

      return path === '/api/contact'
        ? handleContact(request,env)
        : handleRating(request,env);
    }

    const acceptsHTML =
      (request.headers.get('Accept') || '')
        .includes('text/html');

    const pageRequest =
      request.method === 'GET' &&
      acceptsHTML &&
      (
        path.endsWith('/') ||
        path.endsWith('.html') ||
        !path.split('/').pop().includes('.')
      );

    if (pageRequest && env.MAINTENANCE_KV) {
      try {
        const active = await env.MAINTENANCE_KV.get(KEY);

        if (active === 'true') {
          return new Response(
            maintenancePage,
            {headers:HEADERS}
          );
        }
      } catch (error) {
        console.error('Maintenance lookup failed',error);
      }
    }

    return env.ASSETS.fetch(request);
  }
};
