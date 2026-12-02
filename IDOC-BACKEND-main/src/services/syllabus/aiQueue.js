const queue = [];
let processing = false;

async function addAIJob(job) {
  return new Promise((resolve, reject) => {
    queue.push({
      job,
      resolve,
      reject,
    });

    processQueue();
  });
}

async function processQueue() {
  if (processing || queue.length === 0) {
    return;
  }

  processing = true;

  const current = queue.shift();

  try {
    const result = await current.job();

    current.resolve(result);
  } catch (error) {
    current.reject(error);
  } finally {
    processing = false;

    processQueue();
  }
}

module.exports = {
  addAIJob,
};