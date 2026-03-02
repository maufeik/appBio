export interface UniProtResponse {
  sequence: {
    value: string;
  };
}

export async function getProtein(proteinId: string): Promise<string> {

    const url = `https://rest.uniprot.org/uniprotkb/${proteinId}.json`

    try {

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Error al buscar la proteína ${proteinId}: ${response.statusText}`);
    }

    const data: UniProtResponse = await response.json();

    return data.sequence.value;

  } catch (error) {
    console.error("Hubo un fallo en la petición:", error);
    throw error;
  }
}