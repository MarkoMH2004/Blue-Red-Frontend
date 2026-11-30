import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Subscription } from 'rxjs';
import { UsuarioDTO } from '../../../models/UsuarioDTO';
import { Usuarioservice } from '../../../services/usuarioservice';

@Component({
  selector: 'app-usuarioupdatecomponent',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatCardModule,
  ],
  templateUrl: './usuarioupdatecomponent.html',
  styleUrl: './usuarioupdatecomponent.css',
})
export class Usuarioupdatecomponent implements OnInit, OnDestroy {
  formulario: FormGroup = new FormGroup({});
  id: number = 0;
  edicion: boolean = false;
  mensaje: string = '';
  esError: boolean = false;

  private rolSub?: Subscription;

  readonly rolesDisponibles = [
    { idRol: 2, label: 'PESCADOR' },
    { idRol: 3, label: 'RESTAURANTE' },
    { idRol: 4, label: 'GUEST' },
  ];

  constructor(
    private uS: Usuarioservice,
    private router: Router,
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private cdr: ChangeDetectorRef
  ) {}

  private get rolSeleccionado(): number {
    return Number(this.formulario.get('idRol')?.value);
  }

  get mostrarLicencia(): boolean {
    // Se oculta para RESTAURANTE (3) y GUEST (4)
    return this.rolSeleccionado !== 3 && this.rolSeleccionado !== 4;
  }

  get mostrarRuc(): boolean {
    // Se oculta para PESCADOR (2) y GUEST (4)
    return this.rolSeleccionado !== 2 && this.rolSeleccionado !== 4;
  }

  ngOnInit(): void {
    this.formulario = this.fb.group({
      idUsuario: [0],
      nombre: ['', Validators.required],
      apellido: ['', Validators.required],
      correo: ['', [Validators.required, Validators.email]],
      telefono: ['', Validators.required],
      dni: ['', [Validators.required, Validators.pattern(/^\d{8}$/)]],
      idRol: [null, Validators.required],
      numeroLicencia: ['', Validators.required],
      ruc: ['', [Validators.required, Validators.pattern(/^\d{11}$/)]],
      contrasena: ['', Validators.required],
    });

    this.rolSub = this.formulario.get('idRol')?.valueChanges.subscribe(() => {
      this.aplicarReglasCamposPorRol();
      this.cdr.detectChanges();
    });

    this.aplicarReglasCamposPorRol();

    this.route.params.subscribe((params: Params) => {
      this.id = Number(params['id']);
      this.edicion = params['id'] != null && !isNaN(this.id);
      this.init();
    });
  }

  ngOnDestroy(): void {
    this.rolSub?.unsubscribe();
  }

  private aplicarReglasCamposPorRol(): void {
    const rucCtrl = this.formulario.get('ruc');
    const licenciaCtrl = this.formulario.get('numeroLicencia');

    if (rucCtrl) {
      if (!this.mostrarRuc) {
        rucCtrl.clearValidators();
        const valorActual = String(rucCtrl.value ?? '').trim();
        if (!valorActual) {
          rucCtrl.setValue('00000000000', { emitEvent: false });
        }
      } else {
        rucCtrl.setValidators([Validators.required, Validators.pattern(/^\d{11}$/)]);
      }
      rucCtrl.updateValueAndValidity({ emitEvent: false });
    }

    if (licenciaCtrl) {
      if (!this.mostrarLicencia) {
        licenciaCtrl.clearValidators();
        const valorActual = String(licenciaCtrl.value ?? '').trim();
        if (!valorActual) {
          licenciaCtrl.setValue('N/A', { emitEvent: false });
        }
      } else {
        licenciaCtrl.setValidators([Validators.required]);
      }
      licenciaCtrl.updateValueAndValidity({ emitEvent: false });
    }
  }

  init(): void {
    if (this.edicion) {
      this.uS.listId(this.id).subscribe({
        next: (data: UsuarioDTO) => {
          this.formulario.setValue({
            idUsuario: data.idUsuario ?? this.id,
            nombre: data.nombre ?? '',
            apellido: data.apellido ?? '',
            correo: data.correo ?? '',
            telefono: data.telefono ?? '',
            dni: data.dni ?? '',
            idRol: data.idRol ?? null,
            numeroLicencia: data.numeroLicencia ?? '',
            ruc: data.ruc ?? '',
            contrasena: '',
          });
          this.aplicarReglasCamposPorRol();
          this.cdr.detectChanges();
        },
        error: (err: any) => {
          console.log('Error al cargar usuario:', err);
          this.esError = true;
          this.mensaje = 'No se pudieron cargar los datos del usuario.';
          this.cdr.detectChanges();
        },
      });
    }
  }

  actualizarUsuario(): void {
    this.aplicarReglasCamposPorRol();

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const v = this.formulario.value;
    const rucLimpio = String(v.ruc ?? '').trim();
    const licenciaLimpia = String(v.numeroLicencia ?? '').trim();

    const payload: UsuarioDTO = {
      idUsuario: Number(v.idUsuario),
      nombre: String(v.nombre ?? '').trim(),
      apellido: String(v.apellido ?? '').trim(),
      correo: String(v.correo ?? '').trim(),
      telefono: String(v.telefono ?? '').trim(),
      dni: String(v.dni ?? '').trim(),
      idRol: Number(v.idRol),
      numeroLicencia: !this.mostrarLicencia
        ? licenciaLimpia || 'N/A'
        : licenciaLimpia,
      ruc: !this.mostrarRuc
        ? rucLimpio || '00000000000'
        : rucLimpio,
      contrasena: String(v.contrasena ?? '').trim(),
    };

    this.uS.updateUsuario(payload).subscribe({
      next: () => {
        this.esError = false;
        this.mensaje = '¡Se actualizó el usuario correctamente!';
        this.cdr.detectChanges();
        setTimeout(() => {
          this.router.navigate(['/usuarios/listar']);
        }, 1500);
      },
      error: (err: any) => {
        console.log('Ocurrió un error al actualizar usuario:', err);
        this.esError = true;
        this.mensaje =
          typeof err.error === 'string'
            ? err.error
            : err.error?.message || 'Ocurrió un error al actualizar!!';
        this.cdr.detectChanges();
      },
    });
  }

  cancelar(): void {
    this.router.navigate(['/usuarios/listar']);
  }
}