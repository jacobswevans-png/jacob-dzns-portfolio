const KEY = "maintenance_enabled";

const headers = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store"
};

const maintenancePage = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maintenance | Jacob Dzns</title>
<style>
body {
  margin:0;
  min-height:100vh;
  display:grid;
  place-items:center;
  background:#080c17;
  color:#fff;
  font-family:Arial,sans-serif;
  text-align:center;
}
main {padding:30px;max-width:500px}
h1 {font-size:36px}
p {color:#a0acc0;line-height:1.7}
.brand {color:#ff7d86;font-weight:bold}
</style>
</head>
<body>
<main>
  <div class="brand">JACOB DZNS</div>
  <h1>We're updating our portfolio.</h1>
  <p>We're making some improvements to give you
  an even better experience. Please check back soon.</p>
</main>
</body>
</html>`;

const controlPage = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Maintenance Control | Jacob Dzns</title>
<style>
body {
  background:#080c17;
  color:#fff;
  font-family:Arial,sans-serif;
  padding:35px 20px;
}
main {max-width:450px;margin:50px auto}
input,button {
  box-sizing:border-box;
  padding:15px;
  border-radius:10px;
  font-size:16px;
}
input {
  width:100%;
  background:#172138;
  color:white;
  border:1px solid #394761;
  margin:15px 0;
}
button {border:0;margin:5px;cursor:pointer}
.on {background:#ff7d86;color:#080c17}
.off {background:#263247;color:white}
p {color:#a0acc0}
</style>
</head>
<body>
<main>
<h1>Maintenance Control</h1>
<p>Jacob Dzns — Website Management</p>
<label for="token">Private control token</label>
<input id="token" type="password"
 placeholder="Enter your private token"
 autocomplete="off">
<div>
<button class="on" onclick="changeMode(true)">
Turn ON</button>
<button class="off" onclick="changeMode(false)">
Turn OFF</button>
</div>
<p id="result" role="status"></p>
</main>
<script>
async function changeMode(enabled) {
  const token = document.getElementById("token").value;
  const result = document.getElementById("result");
  if (!token) {
    result.textContent = "Enter your token first.";
    return;
  }
  result.textContent = "Updating...";
  try {
    const res = await fetch("/api/maintenance", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({enabled})
    });
    const data = await res.json();
    result.textContent = res.ok
      ? (data.enabled ? "Maintenance is ON" : "Maintenance is OFF")
      : (data.error || "Request failed");
  } catch {
    result.textContent = "Connection failed.";
  }
}
</script>
</body>
</html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Private ON/OFF API
    if (path === "/api/maintenance") {
      if (request.method !== "POST") {
        return new Response("Method not allowed", {
          status: 405,
          headers: {"Allow": "POST"}
        });
      }

      const auth = request.headers.get("Authorization");
      if (!env.MAINTENANCE_TOKEN ||
          auth !== "Bearer " + env.MAINTENANCE_TOKEN) {
        return Response.json(
          {error: "Unauthorized"}, {status: 401}
        );
      }

      if (!env.MAINTENANCE_KV) {
        return Response.json(
          {error: "Storage not configured"},
          {status: 503}
        );
      }

      let data;
      try {
        data = await request.json();
      } catch {
        return Response.json(
          {error: "Invalid JSON"}, {status: 400}
        );
      }

      if (typeof data.enabled !== "boolean") {
        return Response.json(
          {error: "enabled must be true or false"},
          {status: 400}
        );
      }

      await env.MAINTENANCE_KV.put(
        KEY, data.enabled ? "true" : "false"
      );

      return Response.json(
        {success: true, enabled: data.enabled},
        {headers: {"Cache-Control": "no-store"}}
      );
    }

    // Maintenance control page is always accessible.
    if (path === "/maintenance-control" ||
        path === "/maintenance-control.html") {
      return new Response(controlPage, {headers});
    }

    // Only replace ordinary webpage requests.
    // Leave assets and other API endpoints accessible.
    const acceptsHTML =
      request.headers.get("Accept")?.includes("text/html");

    const pageRequest =
      request.method === "GET" &&
      acceptsHTML &&
      (path.endsWith("/") ||
       path.endsWith(".html") ||
       !path.split("/").pop().includes("."));

    if (pageRequest && env.MAINTENANCE_KV) {
      try {
        const active = await env.MAINTENANCE_KV.get(KEY);
        if (active === "true") {
          return new Response(maintenancePage, {headers});
        }
      } catch (error) {
        console.error("Maintenance check failed", error);
      }
    }

    // Serve your normal portfolio.
    return env.ASSETS.fetch(request);
  }
};
