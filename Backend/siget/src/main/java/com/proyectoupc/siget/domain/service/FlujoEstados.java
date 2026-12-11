package com.proyectoupc.siget.domain.service;

import java.util.Collection;
import java.util.List;

import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Transicion;
import com.proyectoupc.siget.domain.enums.CodigoEstado;
import com.proyectoupc.siget.domain.enums.CodigoRol;

/**
 * Grafo de estados del ticket (PLAN.md 4.2).
 *
 * La matriz vive en la base de datos ({@code transiciones} y
 * {@code transicion_rol}); esta clase solo la consulta y la filtra por rol.
 */
public final class FlujoEstados {

    private FlujoEstados() {
    }

    /** Transiciones disponibles desde un estado para un rol concreto. */
    public static List<Transicion> permitidas(Estado origen, Collection<Transicion> todas,
                                               CodigoRol rol) {
        return todas.stream()
                .filter(transicion -> transicion.getOrigen().getId().equals(origen.getId()))
                .filter(transicion -> transicion.permite(rol))
                .toList();
    }

    /**
     * Transiciones que se pueden pedir por {@code PATCH /estado}.
     *
     * RN-EST-04: REABIERTO no se alcanza por este endpoint, solo por
     * {@code POST /reapertura}.
     */
    public static List<Transicion> permitidasParaCambioDeEstado(Estado origen,
                                                                 Collection<Transicion> todas,
                                                                 CodigoRol rol) {
        return permitidas(origen, todas, rol).stream()
                .filter(transicion -> !CodigoEstado.REABIERTO.codigo()
                        .equals(transicion.getDestino().getCodigo()))
                .toList();
    }

    /** Indica si el rol puede ejecutar la transicion indicada. */
    public static boolean puedeTransicionar(Estado origen, Estado destino,
                                             Collection<Transicion> todas, CodigoRol rol) {
        return permitidas(origen, todas, rol).stream()
                .anyMatch(transicion -> transicion.getDestino().getId().equals(destino.getId()));
    }

    /** Codigos de los estados destino alcanzables desde el estado actual. */
    public static List<String> codigosDestino(Collection<Transicion> permitidas) {
        return permitidas.stream().map(transicion -> transicion.getDestino().getCodigo()).toList();
    }
}
