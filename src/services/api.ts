interface ApiProblemDetails {
    title?: string;
    detail?: string;
    errors?: Record<string, string[]>;
}

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
        public readonly validationErrors: Record<string, string[]> = {},
    ) {
        super(message);
        this.name = "ApiError";
    }
}

const API_BASE_URL = "/api";
// Disparado após qualquer alteração salva, para quem precisa recarregar dados.
export const DATA_CHANGED_EVENT = "memo-data-changed";
const inFlightGetRequests = new Map<string, Promise<unknown>>();

export function getFieldValidationErrors(
    errors: Record<string, string[]>,
    fieldName: string,
): string[] {
    const normalizedFieldName = fieldName.toLowerCase();
    return Object.entries(errors)
        .filter(([key]) => key.split(".").at(-1)?.toLowerCase() === normalizedFieldName)
        .flatMap(([, messages]) => messages);
}

export function clearFieldValidationErrors(
    errors: Record<string, string[]>,
    fieldName: string,
): Record<string, string[]> {
    const normalizedFieldName = fieldName.toLowerCase();
    return Object.fromEntries(
        Object.entries(errors).filter(
            ([key]) => key.split(".").at(-1)?.toLowerCase() !== normalizedFieldName,
        ),
    );
}

async function getErrorDetails(response: Response): Promise<{
    message: string;
    validationErrors: Record<string, string[]>;
}> {
    try {
        const problem = (await response.json()) as ApiProblemDetails;
        const validationErrors = problem.errors ?? {};

        return {
            message:
                Object.values(validationErrors).flat().join(" ") ||
                problem.detail ||
                problem.title ||
                response.statusText ||
                `HTTP error ${response.status}`,
            validationErrors,
        };
    } catch {
        return {
            message: response.statusText || `HTTP error ${response.status}`,
            validationErrors: {},
        };
    }
}

async function request<T>(path:string, init?:RequestInit) : Promise<T> {
    const headers = new Headers(init?.headers);

    if (typeof init?.body === "string" && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
    });

    if (!response.ok) {
        const errorDetails = await getErrorDetails(response);
        throw new ApiError(response.status, errorDetails.message, errorDetails.validationErrors);
    }

    if (init?.method !== "GET") {
        window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}

export const api = {
    get<T>(path:string) : Promise<T> {
        const inFlightRequest = inFlightGetRequests.get(path);
        if (inFlightRequest) return inFlightRequest as Promise<T>;

        const requestPromise = request<T>(path, {method: "GET"}).finally(() => {
            inFlightGetRequests.delete(path);
        });
        inFlightGetRequests.set(path, requestPromise);
        return requestPromise;
    },

    post<T>(path:string, body:unknown) : Promise<T> {
        return request<T>(path, {
            method: "POST",
            body: JSON.stringify(body),
        });
    },

    upload<T>(path:string, body:FormData) : Promise<T> {
        return request<T>(path, {method: "POST", body});
    },

    patch<T>(path:string) : Promise<T> {
        return request<T>(path, {method: "PATCH"});
    },

    put<T>(path:string, body:unknown) : Promise<T> {
        return request<T>(path, {
            method: "PUT",
            body: JSON.stringify(body),
        });
    },

    delete(path:string) : Promise<void> {
        return request<void>(path, {method: "DELETE"});
    },
};