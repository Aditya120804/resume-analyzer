const fs = require('fs');
const axios = require('axios');
const FormData = require('form-data');

(async () => {
  try {
    const fd = new FormData();
    fd.append('jobDescription', 'Hiring software engineer with strong React, Node.js, and DSA fundamentals.');
    fd.append('resume', fs.createReadStream('sample.pdf'));

    const res = await axios.post('http://localhost:5000/analyze', fd, {
      headers: fd.getHeaders(),
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 120000,
    });
    console.log('Status:', res.status);
    console.log('Response:', JSON.stringify(res.data, null, 2));
  } catch (err) {
    if (err.response) {
      console.error('Error status:', err.response.status);
      console.error('Error data:', err.response.data);
    } else {
      console.error('Error:', err.message);
    }
    process.exit(1);
  }
})();
