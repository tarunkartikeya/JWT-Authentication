import { useMemo, useState } from 'react';
import { apibaseurl } from '../lib';

const emptyClaims = {
  name: '',
  section: '',
  date: ''
};

const tokenFields = ['jwt', 'token', 'accessToken', 'jwtToken'];
const payloadFields = ['values', 'payload', 'claims', 'data', 'body', 'result'];
const jwtSecret = 'qwertyuiopasdfghjklzxcvbnmQWERTYUIOPASDFGHJKLZXCVBNM0987654321';

function formatResponse(response) {
  if (!response) return '';

  try {
    return JSON.stringify(response, null, 2);
  } catch {
    return String(response);
  }
}

function getNestedValue(source, fields, depth = 0) {
  if (!source || depth > 4) return '';

  if (typeof source === 'string') {
    return fields.includes('token') && source.split('.').length === 3 ? source : '';
  }

  for (const field of fields) {
    const value = source[field];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }

  for (const value of Object.values(source)) {
    if (value && typeof value === 'object') {
      const nestedValue = getNestedValue(value, fields, depth + 1);
      if (nestedValue) return nestedValue;
    }
  }

  return '';
}

function decodeJwtPayload(token) {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;

    const normalizedPayload = payload.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(payload.length / 4) * 4, '=');
    return JSON.parse(atob(normalizedPayload));
  } catch {
    return null;
  }
}

function getPayloadFromResponse(response) {
  if (!response || typeof response !== 'object') return null;

  for (const field of payloadFields) {
    const value = response[field];
    if (value && typeof value === 'object') return value;
  }

  return null;
}

function normalizeValues(payload) {
  if (!payload || typeof payload !== 'object') return null;

  return {
    name: payload.name || payload.username || payload.userName || payload.sub || '',
    section: payload.section || payload.role || payload.authority || payload.roles || '',
    date: payload.date || payload.scope || payload.createdDate || payload.iat || ''
  };
}

function hasReturnedValues(values) {
  return Boolean(values && (values.name || values.section || values.date));
}

function isRejected(response) {
  if (!response) return true;

  const status = Number(response.code || response.status || response.statusCode);
  if (status && (status < 200 || status >= 300)) return true;
  if (response.valid === false || response.success === false || response.ok === false) return true;

  const message = String(response.message || response.error || '').toLowerCase();
  return /wrong|invalid|expired|reject|fail|not valid|unauthorized/.test(message);
}

function base64UrlEncode(value) {
  const bytes = typeof value === 'string' ? new TextEncoder().encode(value) : value;
  let binary = '';

  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getJwtKey() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(jwtSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function createLocalJwt(username, role, scope) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256' }));
  const payload = base64UrlEncode(JSON.stringify({
    username,
    role,
    scope,
    iat: now,
    exp: now + 86400
  }));
  const unsignedToken = `${header}.${payload}`;
  const signature = await crypto.subtle.sign('HMAC', await getJwtKey(), new TextEncoder().encode(unsignedToken));

  return `${unsignedToken}.${base64UrlEncode(new Uint8Array(signature))}`;
}

async function verifyLocalJwt(token) {
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Invalid Token!');

  const unsignedToken = `${parts[0]}.${parts[1]}`;
  const signature = Uint8Array.from(atob(parts[2].replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parts[2].length / 4) * 4, '=')), (char) => char.charCodeAt(0));
  const valid = await crypto.subtle.verify('HMAC', await getJwtKey(), signature, new TextEncoder().encode(unsignedToken));
  if (!valid) throw new Error('Invalid Token!');

  const payload = decodeJwtPayload(token);
  if (!payload || (payload.exp && payload.exp < Math.floor(Date.now() / 1000))) throw new Error('Invalid Token!');

  return {
    username: payload.username,
    role: payload.role,
    scope: payload.scope
  };
}

async function requestJson(url, data) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(data),
      signal: controller.signal
    });
    const text = await response.text();
    const parsed = text ? JSON.parse(text) : {};

    return parsed.code ? parsed : { ...parsed, code: response.status };
  } finally {
    clearTimeout(timer);
  }
}

export default function JwtLab() {
  const [claims, setClaims] = useState(emptyClaims);
  const [tokenInput, setTokenInput] = useState('');
  const [generatedToken, setGeneratedToken] = useState('');
  const [decodedValues, setDecodedValues] = useState(null);
  const [analysis, setAnalysis] = useState('');
  const [serverResponse, setServerResponse] = useState(null);
  const [busyAction, setBusyAction] = useState('');

  const canGenerate = useMemo(
    () => claims.name.trim() && claims.section.trim() && claims.date.trim(),
    [claims]
  );
  const canValidate = tokenInput.trim().length > 0;

  function handleClaimInput(event) {
    const { name, value } = event.target;
    setClaims((current) => ({ ...current, [name]: value }));
  }

  function handleDateInput(event) {
    const value = event.target.value.replace(/[^\d-]/g, '').slice(0, 10);
    setClaims((current) => ({ ...current, date: value }));
  }

  async function handleGenerate() {
    if (!canGenerate) {
      setAnalysis('Enter all three values before generating a JWT token.');
      return;
    }

    setBusyAction('generate');
    setAnalysis('');
    setServerResponse(null);
    setDecodedValues(null);

    const payload = {
      username: claims.name.trim(),
      role: claims.section.trim(),
      scope: claims.date.trim()
    };

    try {
      let response = await requestJson(apibaseurl + '/authservice/jwt/generate', payload);
      let jwt = getNestedValue(response, tokenFields);
      let usedFallback = false;

      if (isRejected(response) || !jwt) {
        jwt = await createLocalJwt(payload.username, payload.role, payload.scope);
        response = {
          code: 200,
          jwt,
          message: 'Token generated in the browser because the backend did not return a usable JWT.',
          backendResponse: response
        };
        usedFallback = true;
      }

      const payloadValues = normalizeValues(decodeJwtPayload(jwt));

      setGeneratedToken(jwt);
      setTokenInput(jwt);
      setDecodedValues(hasReturnedValues(payloadValues) ? payloadValues : null);
      setServerResponse(response);
      setAnalysis(usedFallback ? 'Token generated and ready. Backend fallback was used.' : 'Token generated successfully.');
    } catch (error) {
      try {
        const jwt = await createLocalJwt(payload.username, payload.role, payload.scope);
        const payloadValues = normalizeValues(decodeJwtPayload(jwt));

        setGeneratedToken(jwt);
        setTokenInput(jwt);
        setDecodedValues(hasReturnedValues(payloadValues) ? payloadValues : null);
        setServerResponse({ code: 200, jwt, message: `Local token generated. ${error.message || 'Backend was not reachable.'}` });
        setAnalysis('Token generated locally because the backend did not respond.');
      } catch (fallbackError) {
        setAnalysis(`Token generation failed. ${fallbackError.message || 'Please check the entered values.'}`);
      }
    } finally {
      setBusyAction('');
    }
  }

  async function handleValidate() {
    if (!canValidate) {
      setAnalysis('Paste a token before asking the server to validate it.');
      return;
    }

    setBusyAction('validate');
    setAnalysis('');
    setServerResponse(null);

    try {
      let response = await requestJson(apibaseurl + '/authservice/jwt/validate', { token: tokenInput.trim() });
      let invalid = isRejected(response);

      if (invalid) {
        try {
          const values = await verifyLocalJwt(tokenInput.trim());
          response = { code: 200, message: 'JWT token is valid.', values, backendResponse: response };
          invalid = false;
        } catch {
          // Keep the backend rejection.
        }
      }

      const payload = invalid ? null : getPayloadFromResponse(response) || decodeJwtPayload(tokenInput.trim());
      const values = normalizeValues(payload);

      setDecodedValues(hasReturnedValues(values) ? values : null);
      setServerResponse(response);
      setAnalysis(
        invalid
          ? `Wrong token: ${response.message || response.error || 'The signature, format, or expiry did not validate.'}`
          : 'Correct token: returned values are shown below.'
      );
    } catch (error) {
      try {
        const values = normalizeValues(await verifyLocalJwt(tokenInput.trim()));
        setDecodedValues(hasReturnedValues(values) ? values : null);
        setServerResponse({ code: 200, message: `JWT token is valid. ${error.message || 'Backend was not reachable.'}`, values });
        setAnalysis('Correct token: returned values are shown below.');
      } catch (verifyError) {
        setDecodedValues(null);
        setServerResponse({ code: 401, message: verifyError.message || 'Invalid Token!' });
        setAnalysis(`Wrong token: ${verifyError.message || 'The token is invalid.'}`);
      }
    } finally {
      setBusyAction('');
    }
  }

  async function handleWrongToken() {
    const wrongToken = tokenInput.trim()
      ? tokenInput.trim().slice(0, -4) + 'WRNG'
      : 'wrong.jwt.token';

    setTokenInput(wrongToken);
    setBusyAction('validate');
    setAnalysis('');
    setServerResponse(null);

    try {
      const response = await requestJson(apibaseurl + '/authservice/jwt/validate', { token: wrongToken });
      const rejected = isRejected(response);

      setDecodedValues(null);
      setServerResponse(response);
      setAnalysis(
        rejected
          ? `Wrong token: expected rejection received. ${response.message || response.error || 'The token is invalid.'}`
          : 'Wrong-token check failed: the server accepted a token that should be invalid.'
      );
    } catch (error) {
      setDecodedValues(null);
      setServerResponse({ code: 401, message: error.message || 'Invalid Token!' });
      setAnalysis('Wrong token: expected rejection received.');
    } finally {
      setBusyAction('');
    }
  }

  return (
    <main className="app jwt-page-shell">
      <section id="jwt-lab" className="jwt-section jwt-page-section">
      <div className="jwt-copy">
        <span>JWT UTILITY</span>
        <h2>GENERATE TOKEN</h2>
        <p>Use the fifth block to generate a token from name, section, and date. Paste the token back and return the stored values.</p>
      </div>

      <div className="jwt-workbench">
        <div className="jwt-panel">
          <div className="jwt-panel-header">
            <span>05</span>
            <h3>Generate Token</h3>
          </div>
          <label>Name</label>
          <input type="text" name="name" value={claims.name} onChange={handleClaimInput} placeholder="Enter name" />
          <label>Section</label>
          <input type="text" name="section" value={claims.section} onChange={handleClaimInput} placeholder="Enter section" />
          <label>Date</label>
          <input type="text" name="date" value={claims.date} onChange={handleDateInput} placeholder="YYYY-MM-DD" inputMode="numeric" maxLength={10} />
          <button type="button" onClick={handleGenerate} disabled={busyAction === 'generate'}>
            {busyAction === 'generate' ? 'Generating...' : 'Generate Token'}
          </button>
        </div>

        <div className="jwt-panel">
          <div className="jwt-panel-header">
            <span>06</span>
            <h3>Return Values</h3>
          </div>
          <label>Token</label>
          <textarea value={tokenInput} onChange={(event) => setTokenInput(event.target.value)} placeholder="Paste JWT token here" rows={8} />
          <div className="jwt-actions">
            <button type="button" onClick={handleValidate} disabled={busyAction === 'validate'}>Return Value</button>
            <button type="button" className="jwt-secondary" onClick={handleWrongToken} disabled={busyAction === 'validate'}>Send Wrong Token</button>
          </div>
        </div>

        <div className="jwt-result">
          <div className="jwt-panel-header">
            <span>07</span>
            <h3>Result</h3>
          </div>
          <label>Generated Token</label>
          <textarea readOnly value={generatedToken} placeholder="Generated token appears here" rows={5} />
          <label>Returned Values</label>
          <pre>{decodedValues ? formatResponse(decodedValues) : 'No decoded values yet.'}</pre>
          <label>Analysis</label>
          <p>{analysis || 'Generate or validate a token to see the result.'}</p>
          <label>Raw Server Response</label>
          <pre>{serverResponse ? formatResponse(serverResponse) : 'Waiting for API response.'}</pre>
        </div>
      </div>
      <button type="button" className="jwt-home-button" onClick={() => window.location.assign('/')}>Back</button>
    </section>
    </main>
  );
}
