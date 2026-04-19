const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "queue.json");

function loadQueue() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify({ counter: 0, requests: {} }));
  }
  const data = JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
  // migrate old format
  if (!data.requests) {
    return { counter: 0, requests: data };
  }
  return data;
}

function saveQueue(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

function getNextId() {
  const data = loadQueue();
  data.counter = (data.counter || 0) + 1;
  saveQueue(data);
  return data.counter;
}

function addRequest(requestId, requestData) {
  const data = loadQueue();
  data.requests[requestId] = { ...requestData, status: "pending", createdAt: Date.now() };
  saveQueue(data);
}

function getRequest(requestId) {
  const data = loadQueue();
  return data.requests[requestId] || null;
}

function updateRequest(requestId, updates) {
  const data = loadQueue();
  if (!data.requests[requestId]) return false;
  data.requests[requestId] = { ...data.requests[requestId], ...updates };
  saveQueue(data);
  return true;
}

function getAllPending() {
  const data = loadQueue();
  return Object.entries(data.requests)
    .filter(([, v]) => v.status === "pending")
    .sort((a, b) => {
      if (a[1].priority && !b[1].priority) return -1;
      if (!a[1].priority && b[1].priority) return 1;
      return a[1].createdAt - b[1].createdAt;
    });
}

module.exports = { addRequest, getRequest, updateRequest, getAllPending, getNextId };
