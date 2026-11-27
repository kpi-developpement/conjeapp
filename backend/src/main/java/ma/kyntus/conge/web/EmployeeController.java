package ma.kyntus.conge.web;

import ma.kyntus.conge.service.EmployeeService;
import ma.kyntus.conge.service.PersonnelImportService;
import ma.kyntus.conge.web.dto.Dtos.EmployeeDto;
import ma.kyntus.conge.web.dto.Dtos.EmployeeInput;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService service;
    private final PersonnelImportService importer;

    public EmployeeController(EmployeeService service, PersonnelImportService importer) {
        this.service = service;
        this.importer = importer;
    }

    /** Import d'un fichier de pilotes (.xlsx / .xls / .csv). dryRun=true : aperçu sans écrire en base. */
    @PostMapping(value = "/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> importFile(@RequestParam("file") MultipartFile file,
                                          @RequestParam(defaultValue = "false") boolean dryRun,
                                          @RequestParam(defaultValue = "true") boolean addToExercice,
                                          @RequestParam(required = false) Long exerciceId) throws IOException {
        return importer.importFile(file.getOriginalFilename(), file.getBytes(), dryRun, addToExercice, exerciceId);
    }

    @GetMapping("/template")
    public ResponseEntity<byte[]> template() throws IOException {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"Modele_pilotes.xlsx\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(importer.template());
    }

    @GetMapping
    public List<EmployeeDto> all() {
        return service.all().stream().map(EmployeeDto::of).toList();
    }

    @GetMapping("/next-matricule")
    public Map<String, String> nextMatricule() {
        return Map.of("matricule", service.nextMatricule());
    }

    @GetMapping("/{id}")
    public EmployeeDto get(@PathVariable Long id) {
        return EmployeeDto.of(service.get(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmployeeDto create(@RequestBody EmployeeInput in) {
        return EmployeeDto.of(service.create(in));
    }

    @PutMapping("/{id}")
    public EmployeeDto update(@PathVariable Long id, @RequestBody EmployeeInput in) {
        return EmployeeDto.of(service.update(id, in));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
