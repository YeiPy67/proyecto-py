// Generado por pipeline/prompts/sincronizar.py. No editar a mano: edita pipeline/prompts/ y vuelve a correrlo.
export const ESQUEMAS: Record<string, Record<string, unknown>> = {
 "noticia": {
  "$defs": {
   "texto5": {
    "type": "object",
    "additionalProperties": false,
    "required": [
     "es",
     "en",
     "pt",
     "fr",
     "de"
    ],
    "properties": {
     "es": {
      "type": "string"
     },
     "en": {
      "type": "string"
     },
     "pt": {
      "type": "string"
     },
     "fr": {
      "type": "string"
     },
     "de": {
      "type": "string"
     }
    }
   }
  },
  "type": "object",
  "additionalProperties": false,
  "required": [
   "relevante",
   "basico",
   "normal",
   "avanzado",
   "terminos",
   "afectados",
   "empresas",
   "no_sabemos",
   "certeza",
   "certeza_porque"
  ],
  "properties": {
   "relevante": {
    "type": "boolean"
   },
   "basico": {
    "type": "object",
    "additionalProperties": false,
    "required": [
     "resumen",
     "a_favor",
     "en_contra"
    ],
    "properties": {
     "resumen": {
      "$ref": "#/$defs/texto5"
     },
     "a_favor": {
      "$ref": "#/$defs/texto5"
     },
     "en_contra": {
      "$ref": "#/$defs/texto5"
     }
    }
   },
   "normal": {
    "type": "object",
    "additionalProperties": false,
    "required": [
     "que_paso",
     "por_que_paso",
     "por_que_importa",
     "a_favor",
     "en_contra"
    ],
    "properties": {
     "que_paso": {
      "$ref": "#/$defs/texto5"
     },
     "por_que_paso": {
      "$ref": "#/$defs/texto5"
     },
     "por_que_importa": {
      "$ref": "#/$defs/texto5"
     },
     "a_favor": {
      "type": "array",
      "items": {
       "$ref": "#/$defs/texto5"
      }
     },
     "en_contra": {
      "type": "array",
      "items": {
       "$ref": "#/$defs/texto5"
      }
     }
    }
   },
   "avanzado": {
    "type": "object",
    "additionalProperties": false,
    "required": [
     "mecanismos",
     "a_favor",
     "en_contra",
     "riesgos",
     "datos_a_mirar"
    ],
    "properties": {
     "mecanismos": {
      "$ref": "#/$defs/texto5"
     },
     "a_favor": {
      "type": "array",
      "items": {
       "$ref": "#/$defs/texto5"
      }
     },
     "en_contra": {
      "type": "array",
      "items": {
       "$ref": "#/$defs/texto5"
      }
     },
     "riesgos": {
      "type": "array",
      "items": {
       "$ref": "#/$defs/texto5"
      }
     },
     "datos_a_mirar": {
      "type": "array",
      "items": {
       "type": "object",
       "additionalProperties": false,
       "required": [
        "fecha",
        "que"
       ],
       "properties": {
        "fecha": {
         "type": "string"
        },
        "que": {
         "$ref": "#/$defs/texto5"
        }
       }
      }
     }
    }
   },
   "terminos": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "termino",
      "definicion"
     ],
     "properties": {
      "termino": {
       "$ref": "#/$defs/texto5"
      },
      "definicion": {
       "$ref": "#/$defs/texto5"
      }
     }
    }
   },
   "afectados": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "nombre",
      "simbolo",
      "tipo",
      "efecto",
      "intensidad",
      "plazo",
      "porque"
     ],
     "properties": {
      "nombre": {
       "$ref": "#/$defs/texto5"
      },
      "simbolo": {
       "type": "string"
      },
      "tipo": {
       "type": "string",
       "enum": [
        "empresa",
        "fondo",
        "sector",
        "materia_prima",
        "moneda",
        "cripto",
        "pais"
       ]
      },
      "efecto": {
       "type": "string",
       "enum": [
        "sube",
        "baja",
        "mixto",
        "neutral"
       ]
      },
      "intensidad": {
       "type": "string",
       "enum": [
        "baja",
        "media",
        "alta"
       ]
      },
      "plazo": {
       "type": "string",
       "enum": [
        "dias",
        "meses",
        "anios"
       ]
      },
      "porque": {
       "$ref": "#/$defs/texto5"
      }
     }
    }
   },
   "empresas": {
    "type": "array",
    "items": {
     "type": "object",
     "additionalProperties": false,
     "required": [
      "simbolo",
      "corto",
      "largo",
      "confianza"
     ],
     "properties": {
      "simbolo": {
       "type": "string",
       "enum": [
        "{{SIMBOLOS}}"
       ]
      },
      "corto": {
       "type": "object",
       "additionalProperties": false,
       "required": [
        "tono",
        "texto"
       ],
       "properties": {
        "tono": {
         "type": "string",
         "enum": [
          "positivo",
          "negativo",
          "mixto",
          "neutral"
         ]
        },
        "texto": {
         "$ref": "#/$defs/texto5"
        }
       }
      },
      "largo": {
       "type": "object",
       "additionalProperties": false,
       "required": [
        "tono",
        "texto"
       ],
       "properties": {
        "tono": {
         "type": "string",
         "enum": [
          "positivo",
          "negativo",
          "mixto",
          "neutral"
         ]
        },
        "texto": {
         "$ref": "#/$defs/texto5"
        }
       }
      },
      "confianza": {
       "type": "string",
       "enum": [
        "baja",
        "media",
        "alta"
       ]
      }
     }
    }
   },
   "no_sabemos": {
    "$ref": "#/$defs/texto5"
   },
   "certeza": {
    "type": "string",
    "enum": [
     "baja",
     "media",
     "alta"
    ]
   },
   "certeza_porque": {
    "$ref": "#/$defs/texto5"
   }
  }
 },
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
