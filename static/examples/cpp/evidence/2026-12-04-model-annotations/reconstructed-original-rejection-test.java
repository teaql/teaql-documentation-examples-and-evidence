package com.skynet.codegenerator.cpp;

import static org.junit.Assert.*;

import com.skynet.codegenerator.GenerateContext;
import com.skynet.codegenerator.meta.BaseDomainManager;
import com.skynet.codegenerator.meta.Domain;
import java.io.ByteArrayInputStream;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;
import org.junit.Test;
import org.w3c.dom.Element;

public class CppUnsupportedEncryptionAnnotationTest {
  private static Domain model(String annotation, boolean root) throws Exception {
    byte[] source = Files.readAllBytes(
        Path.of("src/test/resources/models/cpp_shared_load_state_reference.xml"));
    var document = DocumentBuilderFactory.newInstance().newDocumentBuilder()
        .parse(new ByteArrayInputStream(source));
    Element target = root ? document.getDocumentElement()
        : (Element) document.getElementsByTagName("school").item(0);
    assertNotNull(target);
    if (annotation != null) {
      target.setAttribute(annotation, "address");
    } else {
      target.setAttribute("_ui-hidden", "true");
      target.setAttribute("_audit_mask_fields", "address");
      target.setAttribute("_audit_value_max_len", "4");
    }
    var serialized = new StringWriter();
    TransformerFactory.newInstance().newTransformer().transform(
        new DOMSource(document), new StreamResult(serialized));
    GenerateContext context = new GenerateContext(CppCoreGenerator.SCOPE, "model.xml");
    context.setEntranceFile("model.xml");
    context.appendFile("model.xml", serialized.toString().getBytes(StandardCharsets.UTF_8));
    var manager = new BaseDomainManager();
    return manager.getDomain(manager.parse(context));
  }

  private static void rejects(String annotation, boolean root) throws Exception {
    Domain domain = model(annotation, root);
    var error = assertThrows(IllegalArgumentException.class,
        () -> CppCoreGenerator.fromModelSource().generate(domain));
    assertTrue(error.getMessage().contains("C++ unsupported security annotation"));
    assertTrue(error.getMessage().contains(annotation));
    assertTrue(error.getMessage().contains("not implemented"));
  }

  @Test public void rejectsHardEncryptionBeforeEmission() throws Exception {
    rejects("_hard_encrypt", false);
  }

  @Test public void rejectsSoftEncryptionBeforeEmission() throws Exception {
    rejects("_soft_encrypt", false);
  }

  @Test public void rejectsRootLevelEncryptionBeforeConfigurationBinding() throws Exception {
    rejects("_hard_encrypt", true);
  }

  @Test public void keepsUiHintsAndQualifiedAuditPresentationAvailable() throws Exception {
    assertFalse(CppCoreGenerator.fromModelSource().generate(model(null, false)).isEmpty());
  }
}
