package mth.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

@CrossOrigin(origins = "*")
@RestController
public class RolesController {

	@PersistenceContext
	EntityManager entityManager;

	@GetMapping("/roles")
	public Object getRoles() {
		return entityManager
				.createNativeQuery("select role, rolename from roles order by role")
				.getResultList()
				.stream()
				.map(row -> {
					Object[] columns = (Object[]) row;
					Map<String, Object> role = new HashMap<>();
					role.put("role", columns[0]);
					role.put("rolename", columns[1]);
					return role;
				})
				.toList();
	}

	@GetMapping("/menus")
	public Object getMenus() {
		return entityManager
				.createNativeQuery("select mid, menu, icon from menus order by mid")
				.getResultList()
				.stream()
				.map(row -> {
					Object[] columns = (Object[]) row;
					Map<String, Object> menu = new HashMap<>();
					menu.put("mid", columns[0]);
					menu.put("menu", columns[1]);
					menu.put("icon", columns[2]);
					return menu;
				})
				.toList();
	}

	@GetMapping("/role-mappings/{role}")
	public Object getRoleMappings(@PathVariable Long role) {
		Map<String, Object> response = new HashMap<>();
		try {
			List<Long> menuIds = entityManager
					.createNativeQuery("select mid from rolesmapping where role = :role order by mid")
					.setParameter("role", role)
					.getResultList()
					.stream()
					.map(value -> Long.valueOf(value.toString()))
					.toList();

			response.put("code", 200);
			response.put("role", role);
			response.put("menuIds", menuIds);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	@Transactional
	@PostMapping("/roles")
	public Object addRole(@RequestBody Map<String, Object> data) {
		Map<String, Object> response = new HashMap<>();
		try {
			String rolename = data.get("rolename").toString();
			Number role = (Number) entityManager
					.createNativeQuery("select coalesce(max(role), 0) + 1 from roles")
					.getSingleResult();

			entityManager
					.createNativeQuery("insert into roles(role, rolename) values (:role, :rolename)")
					.setParameter("role", role.longValue())
					.setParameter("rolename", rolename)
					.executeUpdate();

			response.put("code", 200);
			response.put("message", "Role added successfully");
			response.put("role", role.longValue());
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	@Transactional
	@PostMapping("/menus")
	public Object addMenu(@RequestBody Map<String, Object> data) {
		Map<String, Object> response = new HashMap<>();
		try {
			String menu = data.get("menuname").toString();
			Number mid = (Number) entityManager
					.createNativeQuery("select coalesce(max(mid), 0) + 1 from menus")
					.getSingleResult();

			entityManager
					.createNativeQuery("insert into menus(mid, menu, icon) values (:mid, :menu, :icon)")
					.setParameter("mid", mid.longValue())
					.setParameter("menu", menu)
					.setParameter("icon", "dashboard.png")
					.executeUpdate();

			response.put("code", 200);
			response.put("message", "Menu added successfully");
			response.put("mid", mid.longValue());
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	@Transactional
	@PostMapping("/role-mappings")
	public Object mapRoleMenus(@RequestBody Map<String, Object> data) {
		Map<String, Object> response = new HashMap<>();
		try {
			Long role = Long.valueOf(data.get("role").toString());
			List<?> menuIds = (List<?>) data.get("menuIds");

			entityManager
					.createNativeQuery("delete from rolesmapping where role = :role")
					.setParameter("role", role)
					.executeUpdate();

			for (Object menuId : menuIds) {
				entityManager
						.createNativeQuery("insert into rolesmapping(role, mid) values (:role, :mid)")
						.setParameter("role", role)
						.setParameter("mid", Long.valueOf(menuId.toString()))
						.executeUpdate();
			}

			response.put("code", 200);
			response.put("message", "Role menu mapping saved successfully");
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	@Transactional
	@DeleteMapping("/roles")
	public Object deleteRole(@RequestBody Map<String, Object> data) {
		Map<String, Object> response = new HashMap<>();
		try {
			Long role = data.get("role") != null ? Long.valueOf(data.get("role").toString()) : null;

			if (role == null && data.get("rolename") != null) {
				Object result = entityManager
						.createNativeQuery("select role from roles where lower(rolename) = lower(:rolename)")
						.setParameter("rolename", data.get("rolename").toString())
						.getSingleResult();
				role = Long.valueOf(result.toString());
			}

			if (role == null) {
				response.put("code", 400);
				response.put("message", "Role is required");
				return response;
			}

			entityManager
					.createNativeQuery("delete from rolesmapping where role = :role")
					.setParameter("role", role)
					.executeUpdate();

			int deletedRows = entityManager
					.createNativeQuery("delete from roles where role = :role")
					.setParameter("role", role)
					.executeUpdate();

			response.put("code", deletedRows > 0 ? 200 : 404);
			response.put("message", deletedRows > 0 ? "Role removed successfully" : "Role not found");
			response.put("role", role);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}

	@Transactional
	@DeleteMapping("/menus")
	public Object deleteMenus(@RequestBody Map<String, Object> data) {
		Map<String, Object> response = new HashMap<>();
		try {
			List<Long> menuIds;

			if (data.get("menuIds") instanceof List<?> ids) {
				menuIds = ids.stream().map(id -> Long.valueOf(id.toString())).toList();
			} else if (data.get("mid") != null) {
				menuIds = List.of(Long.valueOf(data.get("mid").toString()));
			} else if (data.get("menuname") != null) {
				Object result = entityManager
						.createNativeQuery("select mid from menus where lower(menu) = lower(:menu)")
						.setParameter("menu", data.get("menuname").toString())
						.getSingleResult();
				menuIds = List.of(Long.valueOf(result.toString()));
			} else {
				response.put("code", 400);
				response.put("message", "Menu is required");
				return response;
			}

			for (Long mid : menuIds) {
				entityManager
						.createNativeQuery("delete from rolesmapping where mid = :mid")
						.setParameter("mid", mid)
						.executeUpdate();

				entityManager
						.createNativeQuery("delete from menus where mid = :mid")
						.setParameter("mid", mid)
						.executeUpdate();
			}

			response.put("code", 200);
			response.put("message", "Menu removed successfully");
			response.put("menuIds", menuIds);
		} catch (Exception e) {
			response.put("code", 500);
			response.put("message", e.getMessage());
		}
		return response;
	}
}
