interface ApiProblemDetails {
    title?: string;
    detail?: string;
    errors?: Record<string, string[]>;
}

export class ApiError extends Error {
    constructor(
        public readonly satus: number,
        message: string,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

const API_BASE_URL = "/api";

async function mensagemDeErro(response:Response) : Promise<string> {
    try {
        const problem = (await response.json()) as ApiProblemDetails;
        const errosDeValidacao = Object.values(problem.errors ?? {}).flat();

        return (
            errosDeValidacao.join(" ") ||
            problem.detail ||
            problem.title ||
            response.statusText ||
            `Erro HTTP ${response.status}`
        );
    } catch {
        return response.statusText || `Erro HTTP ${response.status}`;
    }
}

async function request<T>(path:string, init?:RequestInit) : Promise<T> {
    const headers = new Headers(init?.headers);

    if (init?.body !== undefined && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...init,
        headers,
    });

    if (!response.ok) {
        throw new ApiError(response.status, await mensagemDeErro(response));
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return response.json() as Promise<T>;
}

export const api = {
    get<T>(path:string) : Promise<T> {
        return request<T>(path, {method: "GET"});
    },

    post<T>(path:string, body:unknown) : Promise<T> {
        return request<T>(path, {
            method: "POST",
            body: JSON.stringify(body),
        });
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