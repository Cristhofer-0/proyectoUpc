package com.proyectoupc.siget.application.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.proyectoupc.siget.application.dto.ActorAutenticado;
import com.proyectoupc.siget.application.dto.CatalogosCommand.CategoriaCommand;
import com.proyectoupc.siget.application.dto.CatalogosCommand.EstadoCommand;
import com.proyectoupc.siget.application.dto.CatalogosCommand.PrioridadCommand;
import com.proyectoupc.siget.application.dto.CatalogosDto.CategoriaDTO;
import com.proyectoupc.siget.application.dto.CatalogosDto.EstadoDTO;
import com.proyectoupc.siget.application.dto.CatalogosDto.PrioridadDTO;
import com.proyectoupc.siget.domain.entity.Categoria;
import com.proyectoupc.siget.domain.entity.Estado;
import com.proyectoupc.siget.domain.entity.Prioridad;
import com.proyectoupc.siget.domain.enums.CodigoPermiso;
import com.proyectoupc.siget.domain.enums.CodigoRol;
import com.proyectoupc.siget.domain.exception.AccesoDenegadoException;
import com.proyectoupc.siget.domain.exception.CatalogoDuplicadoException;
import com.proyectoupc.siget.domain.exception.NotFoundException;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.CategoriaRepository;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.EstadoRepository;
import com.proyectoupc.siget.domain.repository.CatalogosPorts.PrioridadRepository;

@ExtendWith(MockitoExtension.class)
class CatalogosUseCaseImplTest {

    @Mock
    private CategoriaRepository categoriaRepository;

    @Mock
    private PrioridadRepository prioridadRepository;

    @Mock
    private EstadoRepository estadoRepository;

    private CategoriaUseCaseImpl categoriaUseCase;
    private PrioridadUseCaseImpl prioridadUseCase;
    private EstadoUseCaseImpl estadoUseCase;

    private final ActorAutenticado admin = new ActorAutenticado(1L, "admin@siget.com",
        "Admin", CodigoRol.ADMINISTRADOR, Set.of(CodigoPermiso.CATALOGO_ADMIN));
    private final ActorAutenticado tecnico = new ActorAutenticado(2L, "tec@siget.com",
        "Tecnico", CodigoRol.TECNICO, Set.of());

    @BeforeEach
    void setUp() {
        categoriaUseCase = new CategoriaUseCaseImpl(categoriaRepository);
        prioridadUseCase = new PrioridadUseCaseImpl(prioridadRepository);
        estadoUseCase = new EstadoUseCaseImpl(estadoRepository);
    }

    @Test
    void gestionaCrudDeCategoriasYValidaDuplicados() {
        Categoria hardware = new Categoria(1L, "Hardware", "Equipos", true);
        when(categoriaRepository.listar(true)).thenReturn(List.of(hardware));
        when(categoriaRepository.buscarPorId(1L)).thenReturn(Optional.of(hardware));
        when(categoriaRepository.buscarPorId(99L)).thenReturn(Optional.empty());

        assertThat(categoriaUseCase.listar(tecnico, true)).hasSize(1);
        assertThat(categoriaUseCase.obtener(tecnico, 1L).nombre()).isEqualTo("Hardware");
        assertThatThrownBy(() -> categoriaUseCase.obtener(tecnico, 99L))
            .isInstanceOf(NotFoundException.class);

        assertThatThrownBy(() -> categoriaUseCase.crear(tecnico,
            new CategoriaCommand("Redes", "VPN", true)))
            .isInstanceOf(AccesoDenegadoException.class);

        when(categoriaRepository.buscarPorNombre("Hardware")).thenReturn(Optional.of(hardware));
        assertThatThrownBy(() -> categoriaUseCase.crear(admin,
            new CategoriaCommand("Hardware", "Duplicada", true)))
            .isInstanceOf(CatalogoDuplicadoException.class);

        when(categoriaRepository.buscarPorNombre("Seguridad")).thenReturn(Optional.empty());
        when(categoriaRepository.guardar(any())).thenAnswer(inv -> {
            Categoria c = inv.getArgument(0);
            return new Categoria(2L, c.getNombre(), c.getDescripcion(), c.isActivo());
        });

        CategoriaDTO creada = categoriaUseCase.crear(admin,
            new CategoriaCommand("Seguridad", "Accesos", false));
        assertThat(creada.id()).isEqualTo(2L);
        assertThat(creada.activo()).isFalse();

        when(categoriaRepository.buscarPorNombre("Seguridad TI")).thenReturn(Optional.empty());
        CategoriaDTO actualizada = categoriaUseCase.actualizar(admin, 1L,
            new CategoriaCommand("Seguridad TI", "Nueva desc", true));
        assertThat(actualizada.nombre()).isEqualTo("Seguridad TI");

        categoriaUseCase.desactivar(admin, 1L);
        assertThat(hardware.isActivo()).isFalse();
        verify(categoriaRepository, times(2)).guardar(hardware);
    }

    @Test
    void gestionaCrudDePrioridadesYValidaCampos() {
        Prioridad alta = new Prioridad(1L, "Alta", 2, 60, 240, "Urgente", true);
        when(prioridadRepository.listar(false)).thenReturn(List.of(alta));
        when(prioridadRepository.buscarPorId(1L)).thenReturn(Optional.of(alta));

        assertThat(prioridadUseCase.listar(admin, false)).hasSize(1);
        assertThat(prioridadUseCase.obtener(admin, 1L).nivel()).isEqualTo(2);

        assertThatThrownBy(() -> prioridadUseCase.crear(admin,
            new PrioridadCommand(" ", 1, 30, 60, "Desc", true)))
            .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> prioridadUseCase.crear(admin,
            new PrioridadCommand("Critica", 1, null, 60, "Desc", true)))
            .isInstanceOf(IllegalArgumentException.class);

        when(prioridadRepository.buscarPorNombre("Alta")).thenReturn(Optional.of(alta));
        assertThatThrownBy(() -> prioridadUseCase.crear(admin,
            new PrioridadCommand("Alta", 1, 30, 60, "Desc", true)))
            .isInstanceOf(CatalogoDuplicadoException.class);

        when(prioridadRepository.buscarPorNombre("Critica")).thenReturn(Optional.empty());
        when(prioridadRepository.guardar(any())).thenAnswer(inv -> {
            Prioridad p = inv.getArgument(0);
            return new Prioridad(2L, p.getNombre(), p.getNivel(), p.getTiempoRespuestaMin(),
                p.getTiempoResolucionMin(), p.getDescripcion(), p.isActivo());
        });

        PrioridadDTO creada = prioridadUseCase.crear(admin,
            new PrioridadCommand("Critica", 1, 15, 60, "Maxima", false));
        assertThat(creada.id()).isEqualTo(2L);
        assertThat(creada.activo()).isFalse();

        PrioridadDTO actualizada = prioridadUseCase.actualizar(admin, 1L,
            new PrioridadCommand(null, 1, 45, 180, "Actualizada", true));
        assertThat(actualizada.tiempoRespuestaMin()).isEqualTo(45);

        prioridadUseCase.desactivar(admin, 1L);
        assertThat(alta.isActivo()).isFalse();
    }

    @Test
    void gestionaCrudDeEstadosYProtegeEstadosDeSistema() {
        Estado sistema = new Estado(1L, "NUEVO", "Nuevo", "Inicial", "#16A34A",
            1, true, false, false, true, true);
        Estado personalizado = new Estado(10L, "PERSONALIZADO_1", "En revision", "Custom", "#000000",
            8, false, false, false, false, true);

        when(estadoRepository.listar(true)).thenReturn(List.of(sistema));
        when(estadoRepository.buscarPorId(1L)).thenReturn(Optional.of(sistema));
        when(estadoRepository.buscarPorId(10L)).thenReturn(Optional.of(personalizado));

        assertThat(estadoUseCase.listar(admin, true)).hasSize(1);
        assertThat(estadoUseCase.obtener(admin, 1L).codigo()).isEqualTo("NUEVO");

        assertThatThrownBy(() -> estadoUseCase.crear(admin,
            new EstadoCommand("", "Desc", "#FFFFFF", 5, true)))
            .isInstanceOf(IllegalArgumentException.class);

        when(estadoRepository.guardar(any())).thenAnswer(inv -> {
            Estado e = inv.getArgument(0);
            return new Estado(10L, e.getCodigo(), e.getNombre(), e.getDescripcion(), e.getColor(),
                e.getOrden(), e.isEsInicial(), e.isEsFinal(), e.isPausaSla(),
                e.isEsSistema(), e.isActivo());
        });

        EstadoDTO creado = estadoUseCase.crear(admin,
            new EstadoCommand("En revision", "Custom", "#000000", 8, true));
        assertThat(creado.esSistema()).isFalse();
        assertThat(creado.codigo()).startsWith("PERSONALIZADO_");

        EstadoDTO actualizado = estadoUseCase.actualizar(admin, 1L,
            new EstadoCommand("Nuevo ticket", null, "#15803D", 1, true));
        assertThat(actualizado.nombre()).isEqualTo("Nuevo ticket");

        // No permite desactivar estado del sistema
        assertThatThrownBy(() -> estadoUseCase.desactivar(admin, 1L))
            .isInstanceOf(AccesoDenegadoException.class);

        // Si permite desactivar estado personalizado
        estadoUseCase.desactivar(admin, 10L);
        assertThat(personalizado.isActivo()).isFalse();
    }
}
