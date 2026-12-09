const API_URL = process.env.NEXT_PUBLIC_API_URL;

type RequestOptions = RequestInit & {
  retry?: boolean;
  responseType?: "json" | "blob";
};

export async function apiClient(
  endpoint: string,
  options: RequestOptions = {}
) {
  if (!API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not configured"
    );
  }

  const {
    retry = true,
    responseType,
    headers,
    ...fetchOptions
  } = options;

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("accessToken")
      : null;

  const requestHeaders = new Headers(
    headers
  );

  if (token) {
    requestHeaders.set(
      "Authorization",
      `Bearer ${token}`
    );
  }

  /*
   * Don't override Content-Type for FormData.
   */
  if (
    !(fetchOptions.body instanceof FormData)
  ) {
    requestHeaders.set(
      "Content-Type",
      "application/json"
    );
  }

  const url = `${API_URL}${endpoint}`;

  console.log(
    "API REQUEST:",
    {
      method:
        fetchOptions.method || "GET",
      url,
    }
  );

  const response = await fetch(url, {
    ...fetchOptions,

    credentials: "include",

    headers: requestHeaders,
  });

  /*
   * Token expired
   */
  if (
    response.status === 401 &&
    retry
  ) {
    const refreshed =
      await refreshAccessToken();

    if (refreshed) {
      return apiClient(
        endpoint,
        {
          ...options,
          retry: false,
        }
      );
    }
  }

  const isBlob =
    responseType === "blob";

  /*
   * Read response safely.
   */
  let data: any;

  if (isBlob) {
    data =
      await response.blob();
  } else {
    const text =
      await response.text();

    console.log(
      "API RAW RESPONSE:",
      {
        status: response.status,
        endpoint,
        text,
      }
    );

    if (!text) {
      data = {};
    } else {
      try {
        data = JSON.parse(text);
      } catch (error) {
        console.error(
          "API JSON PARSE ERROR:",
          error
        );

        throw new Error(
          "Server returned invalid JSON"
        );
      }
    }
  }

  console.log(
    "API PARSED RESPONSE:",
    {
      endpoint,
      status: response.status,
      data,
    }
  );

  if (!response.ok) {
    console.error(
      "API ERROR:",
      {
        status: response.status,
        endpoint,
        data,
      }
    );

    throw new Error(
      !isBlob && (data?.error || data?.message)
        ? data.error || data.message
        : `API request failed (${response.status})`
    );
  }

  return data;
}


/* =========================================================
   REFRESH ACCESS TOKEN
========================================================= */

async function refreshAccessToken(): Promise<boolean> {
  try {
    const response =
      await fetch(
        `${API_URL}/api/auth/refresh`,
        {
          method: "POST",

          credentials: "include",
        }
      );

    if (!response.ok) {
      if (
        typeof window !==
        "undefined"
      ) {
        localStorage.removeItem(
          "accessToken"
        );
      }

      return false;
    }

    const data =
      await response.json();

    if (!data?.accessToken) {
      return false;
    }

    if (
      typeof window !==
      "undefined"
    ) {
      localStorage.setItem(
        "accessToken",
        data.accessToken
      );
    }

    return true;

  } catch (error) {

    console.error(
      "Token refresh failed:",
      error
    );

    return false;
  }
}