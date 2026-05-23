const fetch = globalThis.fetch;
async function test(port) {
  try {
    const res = await fetch(`http://localhost:${port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "admin", password: "admin123" }),
    });
    console.log("port", port, "login status", res.status);
    const data = await res.text();
    console.log(data);
    if (res.ok) {
      const json = JSON.parse(data);
      const token = json.token;
      const create = await fetch(`http://localhost:${port}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({
          name: "Test User",
          username: "testuser1",
          email: "test1@example.com",
          password: "pass123",
          role: "NORMAL_WORKER",
          phone: "0912",
          department: "Operation",
          region: "CENTERAL OFFICE",
        }),
      });
      console.log("create status", create.status, await create.text());
    }
  } catch (e) {
    console.error(port, e.message);
  }
}

(async () => {
  await test(3001);
  await test(3009);
})();
