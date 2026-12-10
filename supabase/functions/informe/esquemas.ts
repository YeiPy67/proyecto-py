// Generado por pipeline/prompts/sincronizar.py. No editar a mano: edita pipeline/prompts/ y vuelve a correrlo.
export const ESQUEMAS: Record<string, Record<string, unknown>> = {
 "informe": {
  "type": "object",
  "additionalProperties": false,
  "required": [
   "titulo",
   "estado_general",
   "noticias",
   "riesgos",
   "escenarios",
   "fechas",
   "activos",
   "vigilar",
   "cierre"
  ],
  "properties": {
   "titulo": {
    "type": "string"
   },
   "estado_general": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "noticias": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "riesgos": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "escenarios": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "fechas": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "f",
      "texto"
     ],
     "properties": {
      "f": {
       "type": "string"
      },
      "texto": {
       "type": "string"
      }
     }
    }
   },
   "activos": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "s",
      "parrafos"
     ],
     "properties": {
      "s": {
       "type": "string"
      },
      "parrafos": {
       "type": "array",
       "items": {
        "type": "string"
       }
      }
     }
    }
   },
   "vigilar": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "cierre": {
    "type": "string"
   }
  }
 },
 "semana": {
  "type": "object",
  "additionalProperties": false,
  "required": [
   "titulo",
   "parrafos",
   "dias",
   "vigilar"
  ],
  "properties": {
   "titulo": {
    "type": "string"
   },
   "parrafos": {
    "type": "array",
    "items": {
     "type": "string"
    }
   },
   "dias": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "f",
      "texto"
     ],
     "properties": {
      "f": {
       "type": "string"
      },
      "texto": {
       "type": "string"
      }
     }
    }
   },
   "vigilar": {
    "type": "array",
    "items": {
     "type": "string"
    }
   }
  }
 }
};
