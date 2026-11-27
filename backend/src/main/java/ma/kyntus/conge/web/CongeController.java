package ma.kyntus.conge.web;

import ma.kyntus.conge.service.CongeService;
import ma.kyntus.conge.service.ExcelService;
import ma.kyntus.conge.web.dto.Dtos.*;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CongeController {

    private final CongeService service;
    private final ExcelService excel;

    public CongeController(CongeService service, ExcelService excel) {
        this.service = service;
        this.excel = excel;
    }

    @GetMapping("/conges")
    public List<CongeRowDto> rows(@RequestParam(required = false) Long exerciceId) {
        return service.rows(exerciceId);
    }

    @PostMapping("/conges")
    @ResponseStatus(HttpStatus.CREATED)
    public CongeRowDto create(@RequestBody CongeCreate in) {
        return service.create(in);
    }

    @PostMapping("/conges/add-all")
    public Map<String, Integer> addAll(@RequestParam(required = false) Long exerciceId) {
        return Map.of("ajoutes", service.addAllEmployees(exerciceId));
    }

    @PutMapping("/conges/{id}")
    public CongeRowDto update(@PathVariable Long id, @RequestBody CongeUpdate in) {
        return service.update(id, in);
    }

    @PatchMapping("/conges/{id}/mois/{index}")
    public CongeRowDto patchMois(@PathVariable Long id, @PathVariable int index, @RequestBody MoisPatch in) {
        return service.patchMois(id, index, in.value());
    }

    @DeleteMapping("/conges/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@RequestParam(required = false) Long exerciceId) {
        return service.dashboard(exerciceId);
    }

    @GetMapping("/excel/export")
    public ResponseEntity<byte[]> export(@RequestParam(required = false) Long exerciceId) throws IOException {
        byte[] data = excel.export(exerciceId);
        int annee = service.exercice(exerciceId).getAnnee();
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"Etat_conge_" + annee + ".xlsx\"")
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(data);
    }

    @PostMapping(value = "/excel/import", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> importFile(@RequestParam("file") MultipartFile file,
                                          @RequestParam(required = false) Long exerciceId,
                                          @RequestParam(defaultValue = "false") boolean replace) throws IOException {
        return excel.importFile(file.getInputStream(), exerciceId, replace);
    }
}
