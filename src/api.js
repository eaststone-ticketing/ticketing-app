import { getToken } from "./Helpers/auth.js";

const API_URL = import.meta.env.VITE_API_URL || "http://192.168.8.171:5000";

export async function getKyrkogardar() {
    const res = await fetch (`${API_URL}/kyrkogardar`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`,
                },
              credentials: 'include'
              });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    
    return res.json();
}

export async function addKyrkogard(kyrkogard) {
    const res = await fetch (`${API_URL}/kyrkogardar`, {
        method: "POST",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`} ,
        credentials: 'include',
        body: JSON.stringify(kyrkogard)
    });

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function removeKyrkogard(id) {
    const res = await fetch (`${API_URL}/kyrkogardar/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`
                },
          credentials: 'include',});

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json(
    )
}

export async function getArenden() {
    const res = await fetch (`${API_URL}/arenden`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`,
                },
        credentials: 'include',});

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addArende(arende) {
    const res = await fetch (`${API_URL}/arenden`, {
        method: "POST",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
        body: JSON.stringify(arende),
        credentials: 'include',      
    });

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function removeArende(id) {
    const res = await fetch (`${API_URL}/arenden/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
        credentials: 'include'});

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getKunder() {
    const res = await fetch (`${API_URL}/kunder`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`,},
                credentials: 'include'});

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addKund(kund) {
    const res = await fetch (`${API_URL}/kunder`, {
        method: "POST",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
        credentials: 'include',
        body: JSON.stringify(kund)      
    });

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function removeKunder(id) {
    const res = await fetch (`${API_URL}/kunder/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`
    }, credentials: 'include'});

    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getGodkannanden() {
    const res = await fetch (`${API_URL}/godkannanden`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch godkannanden: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addGodkannande(godkannande) {
    const res = await fetch (`${API_URL}/godkannanden`, {
    method: "POST",
    headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include',
    body: JSON.stringify(godkannande)      
    });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function removeGodkannande(id) {
    const res = await fetch (`${API_URL}/godkannanden/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getKommentarer() {
    const res = await fetch (`${API_URL}/kommentarer`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch kommentarer: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addKommentarer(kommentar) {
  try {
    const res = await fetch(`${API_URL}/kommentarer`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(kommentar),
    });

    if (!res.ok) {
      throw new Error(`Failed to add kommentar: ${res.statusText} This is the object ${JSON.stringify(kommentar)}`);
    }

    const newKommentar = await res.json();
    return newKommentar;
  } catch (error) {
    console.error("Error adding kommentar:", error);
    throw error;  // You can re-throw or handle the error here
  }
}

export async function uploadPhoto(file, arendeID) {
  const token = await getToken();

  const res = await fetch(`${API_URL}/api/upload-url`, {
    method: "POST",
    headers: {"Content-Type": "application/json",
              "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify({
      arendeID,
      fileType: file.type
    })
  });

  if (!res.ok){
    console.error("Failed to get upload URL")
  }

  const { uploadUrl, key } = await res.json();
  await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: {
      "Content-Type": file.type
    }
  });

  
  
  return key;
}

export async function removeKommentarer(id) {
    const res = await fetch (`${API_URL}/kommentarer/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getLeveranser() {
    const res = await fetch (`${API_URL}/leveranser`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch leveranser: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addLeveranser(leverans) {
  try {
    const res = await fetch(`${API_URL}/leveranser`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(leverans),
    });

    if (!res.ok) {
      throw new Error(`Failed to add leverans: ${res.statusText} This is the object ${JSON.stringify(leverans)}`);
    }

    const newLeverans = await res.json();
    return newLeverans;
  } catch (error) {
    console.error("Error adding leverans:", error);
    throw error;  // You can re-throw or handle the error here
  }
}

export async function removeLeveranser(id) {
    const res = await fetch (`${API_URL}/leveranser/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}


export async function getKomponenter() {
    const res = await fetch (`${API_URL}/komponenter`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch komponenter: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addKomponenter(komponent) {
  try {
    const res = await fetch(`${API_URL}/komponenter`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(komponent),
    });

    if (!res.ok) {
      throw new Error(`Failed to add komponent: ${res.statusText} This is the object ${JSON.stringify(komponent)}`);
    }

    const newKomponent = await res.json();
    return newKomponent;
  } catch (error) {
    console.error("Error adding komponent:", error);
    throw error;  
  }
}

export async function removeKomponenter(id) {
    const res = await fetch (`${API_URL}/komponenter/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getUsers() {
  const res = await fetch (`${API_URL}/users`, {
    headers: {"Content-Type": "application/json",
              "Authorization": `Bearer ${await getToken()}`},
              credentials: 'include'
    });
  
  if (!res.ok) {
    console.log(`Error: ${res.status} - ${res.statusText}`);
    throw new Error(`Failed to fetch traces: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }

  return res.json();
}

export async function getTraces() {
    const res = await fetch (`${API_URL}/traces`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch traces: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addTraces(trace) {
  try {
    const res = await fetch(`${API_URL}/traces`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(trace),
    });

    if (!res.ok) {
      throw new Error(`Failed to add trace: ${res.statusText} This is the object ${JSON.stringify(trace)}`);
    }

    const newTrace = await res.json();
    return newTrace;
  } catch (error) {
    console.error("Error adding trace:", error);
    throw error;  
  }
}

export async function removeTraces(id) {
    const res = await fetch (`${API_URL}/traces/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getStenar() {
    const res = await fetch (`${API_URL}/stenar`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch stenar: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addSten(sten) {
  try {
    const res = await fetch(`${API_URL}/stenar`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(sten),
    });

    if (!res.ok) {
      throw new Error(`Failed to add sten: ${res.statusText} This is the object ${JSON.stringify(sten)}`);
    }

    const newSten = await res.json();
    return newSten;
  } catch (error) {
    console.error("Error adding sten:", error);
    throw error;  
  }
}

export async function removeSten(id) {
    const res = await fetch (`${API_URL}/stenar/${id}`, {
        method: "DELETE",
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include'});
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function getBilder() {
    const res = await fetch (`${API_URL}/bilder`, {
        headers: {"Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                  credentials: 'include'
                 });

    if (!res.ok) {
        console.log(`Error: ${res.status} - ${res.statusText}`);
        throw new Error(`Failed to fetch stenar: ${res.status} ${res.statusText}`);
    }
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
    return res.json();
}

export async function addBild(bild) {
  try {
    const res = await fetch(`${API_URL}/bilder`, {
      method: "POST",
      headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
                credentials: 'include',
      body: JSON.stringify(bild),
    });

    if (!res.ok) {
      throw new Error(`Failed to add bild: ${res.statusText} This is the object ${JSON.stringify(bild)}`);
    }

    const newBild = await res.json();
    return newBild;
  } catch (error) {
    console.error("Error adding bild:", error);
    throw error;  
  }
}

export async function updateBild(id, data) {
  const res = await fetch(`${API_URL}/bilder/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(`Failed to update bild: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function updateGodkannande(id,data) {
    const res = await fetch(`${API_URL}/godkannanden/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`},
    credentials: 'include',
    body: JSON.stringify(data)
  });

  const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateKyrkogard(id, data) {
  const res = await fetch(`${API_URL}/kyrkogardar/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`} ,
    credentials: 'include',
    body: JSON.stringify(data)
  });

  const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateArende(id, data) {
  const res = await fetch(`${API_URL}/arenden/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`} ,
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function sendSigningEmail(arendeId, { includeComments, email, subject, body, skissBildId }) {
  const res = await fetch(`${API_URL}/arenden/${arendeId}/send-signing`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify({ includeComments, email, subject, body, skissBildId }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Send failed: ${res.status}`);
  }
  return data;
}

export async function updateKund(id, data) {
  const res = await fetch(`${API_URL}/kunder/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()}`} ,
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateKommentar(id, data) {
  const res = await fetch(`${API_URL}/kommentarer/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()} `},
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateLeverans(id, data) {
  const res = await fetch(`${API_URL}/leveranser/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()} `},
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateKomponent(id, data) {
  const res = await fetch(`${API_URL}/komponenter/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()} `},
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateTrace(id, data) {
  const res = await fetch(`${API_URL}/traces/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                  "Authorization": `Bearer ${await getToken()} `},
    credentials: 'include',
    body: JSON.stringify(data)
  });
    const newToken = res.headers.get("Authorization");
    if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function updateSten(id, data) {
  const res = await fetch(`${API_URL}/stenar/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json",
                "Authorization" : `Bearer ${await getToken()}`},
    credentials: 'include',
    body: JSON.stringify(data)
  });
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
        localStorage.setItem('user', JSON.stringify({ token: newToken.split(" ")[1] }));
    }
  return res.json();
}

export async function getStenObjekt() {
  const res = await fetch(`${API_URL}/stenObjekt`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch stenObjekt: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function addStenObjekt(sten) {
  const res = await fetch(`${API_URL}/stenObjekt`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(sten),
  });

  if (!res.ok) {
    throw new Error(`Failed to add stenObjekt: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function updateStenObjekt(id, data) {
  const res = await fetch(`${API_URL}/stenObjekt/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(`Failed to update stenObjekt: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function removeStenObjekt(id) {
  const res = await fetch(`${API_URL}/stenObjekt/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to delete stenObjekt: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function getTillbehor() {
  const res = await fetch(`${API_URL}/tillbehor`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch tillbehor: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function addTillbehor(tillbehor) {
  const res = await fetch(`${API_URL}/tillbehor`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(tillbehor),
  });

  if (!res.ok) {
    throw new Error(`Failed to add tillbehor: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function updateTillbehor(id, data) {
  const res = await fetch(`${API_URL}/tillbehor/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(data),
  });

  if (!res.ok) {
    throw new Error(`Failed to update tillbehor: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function removeTillbehor(id) {
  const res = await fetch(`${API_URL}/tillbehor/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to delete tillbehor: ${res.status} ${res.statusText}`);
  }
  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function getSettings() {
  const res = await fetch(`${API_URL}/settings`, {
    headers: { Authorization: `Bearer ${await getToken()}` },
    credentials: "include",
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch settings: ${res.status} ${res.statusText}`);
  }

  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function getSetting(key) {
  const res = await fetch(`${API_URL}/settings/${encodeURIComponent(key)}`, {
    headers: { Authorization: `Bearer ${await getToken()}` },
    credentials: "include",
  });

  if (res.status === 404) return null;

  if (!res.ok) {
    throw new Error(`Failed to fetch setting "${key}": ${res.status} ${res.statusText}`);
  }

  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function updateSetting(key, value) {
  const res = await fetch(`${API_URL}/settings/${encodeURIComponent(key)}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${await getToken()}`,
    },
    credentials: "include",
    body: JSON.stringify(value),
  });

  if (!res.ok) {
    throw new Error(`Failed to update setting "${key}": ${res.status} ${res.statusText}`);
  }

  const newToken = res.headers.get("Authorization");
  if (newToken && newToken.startsWith("Bearer ")) {
    localStorage.setItem("user", JSON.stringify({ token: newToken.split(" ")[1] }));
  }
  return res.json();
}

export async function downloadBackup() {
    const res = await fetch(`${API_URL}/backup/database`, {
        headers: {"Authorization": `Bearer ${await getToken()}`},
        credentials: 'include'
    });

    if (!res.ok) {
        const text = await res.text();
        console.error("Backup download failed:", text);
        throw new Error(`Failed to download backup: ${res.status} ${res.statusText}`);
    }

    const blob = await res.blob();
    const disposition = res.headers.get("Content-Disposition") ?? "";
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/);
    const filename = filenameMatch?.[1] ?? `backup-${new Date().toISOString().split("T")[0]}.db`;

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export async function updatePassword(user, passwordIn, passwordCheckerIn){

  const password = passwordIn.trim()
  const passWordChecker = passwordCheckerIn.trim()

  if (password !== passWordChecker){
    window.alert("Lösenorden är inte likadana")
    return
  }

  if (password.length < 5){
    window.alert("Please choose a password that contains 5 characters or more")
    return
  }
  const data = {username:user.username, password:password}
  console.log(user.userId)
  const res = await fetch(`${API_URL}/users/${user.userId}`,
    {
      method: "PUT",
      headers: {"Content-Type": "application/json",
                "Authorization": `Bearer ${await getToken()}`
      },
      credentials: 'include',
      body: JSON.stringify(data)
    });

    if (!res.ok) {
    const text = await res.text(); // will show HTML or error text
    console.error("Password update failed:", text);
    return;
  }

      return res.json();
}